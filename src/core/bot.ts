import { sendTaskReminders } from "../skills/tasks/taskReminder.js";
import { sendQuestion, handleAnswer, getStudyStats } from "../skills/research/studyAssistant.js";
import { Bot, InputFile, Context } from "grammy";
import { hydrateFiles } from "@grammyjs/files";
import { config } from "./config.js";
import { runAgentLoop } from "./agent.js";
import { transcribe, synthesize, isTranscriptionAvailable, isTTSAvailable } from "../skills/communication/voice.js";
import { analyzeImage } from "./llm.js";
import fs from "node:fs";
import path from "node:path";

async function safeReply(ctx: Context, text: string) {
    try {
        await ctx.reply(text, { parse_mode: "Markdown" });
    } catch {
        // Fallback to plain text if Markdown parsing fails (e.g., unescaped characters)
        await ctx.reply(text);
    }
}

export function createBot(): Bot {
    const bot = new Bot(config.telegramBotToken);

    // ─── Files plugin (for downloading voice messages) ────
    bot.api.config.use(hydrateFiles(bot.token));

    // ─── Security: User ID whitelist ──────────────────────
    bot.use(async (ctx, next) => {
        const userId = ctx.from?.id;
        console.log(`📩 [Incoming Update] User ID: ${userId}, Username: ${ctx.from?.username ?? "none"}, Text: ${ctx.message?.text ?? "none"}`);

        if (!userId || !config.allowedUserIds.includes(userId)) {
            console.log(`🚫 [Security] Silently ignoring unauthorized user ID: ${userId}`);
            return;
        }

        await next();
    });

    // ─── Handle voice messages ────────────────────────────
    bot.on("message:voice", async (ctx) => {
        const userName = ctx.from.first_name ?? "User";

        if (!isTranscriptionAvailable()) {
            await ctx.reply("🎤 Voice messages require an OpenAI API key. Set OPENAI_API_KEY in .env.");
            return;
        }

        console.log(`🎤 [${userName}] Voice message (${ctx.message.voice.duration}s)`);

        try {
            await ctx.replyWithChatAction("typing");

            // Download voice file
            const file = await ctx.getFile();
            const fileUrl = `https://api.telegram.org/file/bot${config.telegramBotToken}/${file.file_path}`;
            const response = await fetch(fileUrl);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = Buffer.from(arrayBuffer);

            // Transcribe
            console.log("  🎤 Transcribing...");
            const text = await transcribe(audioBuffer, "voice.ogg");
            console.log(`  📝 Transcript: ${text}`);

            // Echo transcription so user sees what was heard
            await safeReply(ctx, `🎤 _"${text}"_`);

            // Run agent loop with transcribed text
            await ctx.replyWithChatAction("typing");
            const agentResponse = await runAgentLoop(text);

            // Guard: Telegram rejects empty messages
            if (!agentResponse.trim()) {
                console.warn("⚠️ Agent returned empty response, skipping send");
                return;
            }

            // Send text response
            if (agentResponse.length <= 4096) {
                await safeReply(ctx, agentResponse);
            } else {
                const chunks = splitMessage(agentResponse, 4096);
                for (const chunk of chunks) {
                    await safeReply(ctx, chunk);
                }
            }

            // Send voice response if TTS is available
            if (isTTSAvailable()) {
                try {
                    await ctx.replyWithChatAction("record_voice");
                    console.log("  🔊 Synthesizing voice response...");
                    const audioOut = await synthesize(agentResponse);
                    await ctx.replyWithVoice(new InputFile(audioOut, "response.mp3"));
                    console.log("  ✅ Voice response sent");
                } catch (ttsError) {
                    console.error("  ⚠️ TTS failed (text response already sent):", ttsError);
                }
            }
        } catch (error) {
            console.error("❌ Error processing voice message:", error);
            await ctx.reply("⚠️ Failed to process voice message. Please try again.");
        }
    });

    // ─── Handle photo messages (image analysis) ────────────
    bot.on("message:photo", async (ctx) => {
        const userName = ctx.from.first_name ?? "User";

        try {
            await ctx.replyWithChatAction("typing");

            // Get the largest photo variant
            const photos = ctx.message.photo;
            const largest = photos[photos.length - 1];
            const file = await ctx.getFile();
            const fileUrl = `https://api.telegram.org/file/bot${config.telegramBotToken}/${file.file_path}`;
            const response = await fetch(fileUrl);
            const arrayBuffer = await response.arrayBuffer();
            const imageBuffer = Buffer.from(arrayBuffer);

            // Save to data/uploads/
            const uploadsDir = path.join(process.cwd(), "data", "uploads");
            await fs.promises.mkdir(uploadsDir, { recursive: true });
            const ext = ".jpg";
            const fileName = `photo_${Date.now()}${ext}`;
            const savedPath = path.join(uploadsDir, fileName);
            await fs.promises.writeFile(savedPath, imageBuffer);

            console.log(`📸 [${userName}] Photo received (${imageBuffer.length} bytes), saved to ${savedPath}`);

            // Analyze the image with the vision model
            const caption = ctx.message.caption ?? "";
            const analysisPrompt = caption
                ? `The user sent this image with the caption: "${caption}". Analyze the image accordingly.`
                : "Describe what you see in this image in detail.";

            const analysis = await analyzeImage(savedPath, analysisPrompt);
            console.log(`  🔍 Analysis: ${analysis.slice(0, 200)}...`);

            // Send the analysis to the user
            if (analysis.length <= 4096) {
                await safeReply(ctx, `**📸 Image Analysis:**\n\n${analysis}`);
            } else {
                const chunks = splitMessage(analysis, 4096);
                for (let i = 0; i < chunks.length; i++) {
                    const prefix = i === 0 ? "**📸 Image Analysis:**\n\n" : "";
                    await safeReply(ctx, `${prefix}${chunks[i]}`);
                }
            }
        } catch (error) {
            console.error("❌ Error processing photo:", error);
            await ctx.reply("⚠️ Failed to analyze the image. Please try again.");
        }
    });

    // ─── Handle document uploads (PDFs, etc.) ────────────
    bot.on("message:document", async (ctx) => {
        const userName = ctx.from.first_name ?? "User";
        const doc = ctx.message.document;
        const caption = ctx.message.caption ?? "";
        const fileName = doc.file_name ?? "unknown";
        const mimeType = doc.mime_type ?? "";

        console.log(`📎 [${userName}] Document: ${fileName} (${mimeType})${caption ? ` — "${caption}"` : ""}`);

        try {
            await ctx.replyWithChatAction("typing");

            // Download the file to a temp location
            const file = await ctx.getFile();
            const fileUrl = `https://api.telegram.org/file/bot${config.telegramBotToken}/${file.file_path}`;
            const response = await fetch(fileUrl);
            const arrayBuffer = await response.arrayBuffer();
            const fileBuffer = Buffer.from(arrayBuffer);

            // Save to data/uploads/ directory
            const fs = await import("node:fs/promises");
            const path = await import("node:path");
            const uploadsDir = path.default.join(process.cwd(), "data", "uploads");
            await fs.default.mkdir(uploadsDir, { recursive: true });
            const savedPath = path.default.join(uploadsDir, fileName);
            await fs.default.writeFile(savedPath, fileBuffer);

            console.log(`  💾 Saved to: ${savedPath}`);

            // Build a message that gives the agent both the file path and instructions
            let agentMessage: string;
            if (mimeType === "application/pdf") {
                agentMessage = `The user uploaded a PDF file: "${fileName}" (saved at ${savedPath}).`;
                if (caption) {
                    agentMessage += ` Their instructions: ${caption}`;
                } else {
                    agentMessage += ` Please read it with the read_pdf tool and summarize the contents, then ask what they'd like to do with it.`;
                }
            } else {
                agentMessage = `The user uploaded a file: "${fileName}" (type: ${mimeType}, saved at ${savedPath}).`;
                if (caption) {
                    agentMessage += ` Their instructions: ${caption}`;
                } else {
                    agentMessage += ` Let them know the file was received and ask what they'd like to do with it.`;
                }
            }

            await ctx.replyWithChatAction("typing");
            const agentResponse = await runAgentLoop(agentMessage);

            // Guard: Telegram rejects empty messages
            if (!agentResponse.trim()) {
                console.warn("⚠️ Agent returned empty response, skipping send");
                await ctx.reply("📎 File received but I wasn't sure how to respond. Could you give me more specific instructions?");
                return;
            }

            if (agentResponse.length <= 4096) {
                await safeReply(ctx, agentResponse);
            } else {
                const chunks = splitMessage(agentResponse, 4096);
                for (const chunk of chunks) {
                    await safeReply(ctx, chunk);
                }
            }
        } catch (error) {
            console.error("❌ Error processing document:", error);
            await ctx.reply("⚠️ Failed to process the document. Please try again.");
        }
    });

    // ─── Handle text messages ─────────────────────────────
    bot.on("message:text", async (ctx) => {
        const userMessage = ctx.message.text;
        const userName = ctx.from.first_name ?? "User";

        console.log(`📩 [${userName}] ${userMessage}`);

        // Test commands safely inside the scope where userMessage and ctx exist
        if (userMessage === "/test_tasks") {
            console.log("🧪 Manual task reminder test triggered");
            await ctx.replyWithChatAction("typing");
            if (ctx.chat) {
                await sendTaskReminders(bot, ctx.chat.id);
            }
            return;
        }

        if (userMessage === "/test_scan") {
            console.log("🧪 Test scan triggered");
            const { scanTasks } = await import("../skills/tasks/taskReminder.js");
            const tasks = await scanTasks();
            await ctx.reply(`Found ${tasks.length} tasks in your vault. Check the server logs for details.`);
            return;
        }
        
        // Study commands
if (userMessage === "/study") {
    console.log("📚 Study command triggered");
    await ctx.replyWithChatAction("typing");
    await sendQuestion(bot, ctx.chat.id);
    return;
}

if (userMessage === "/stats") {
    console.log("📊 Stats command triggered");
    const stats = await getStudyStats();
    await ctx.reply(stats);
    return;
}

// Check if it's an answer to a question
const answerMatch = userMessage.match(/^([A-Da-d])$/);
if (answerMatch) {
    // Check if we have an active question
    await handleAnswer(bot, ctx.chat.id, answerMatch[1]);
    return;
}

        try {
            // Show "typing..." indicator while processing
            await ctx.replyWithChatAction("typing");

            const response = await runAgentLoop(userMessage);

            // Guard: Telegram rejects empty messages
            if (!response.trim()) {
                console.warn("⚠️ Agent returned empty response, skipping send");
                return;
            }

            // Telegram has a 4096-char limit per message — split if needed
            if (response.length <= 4096) {
                await safeReply(ctx, response);
            } else {
                const chunks = splitMessage(response, 4096);
                for (const chunk of chunks) {
                    await safeReply(ctx, chunk);
                }
            }
        } catch (error) {
            console.error("❌ Error processing message:", error);
            await ctx.reply("⚠️ Something went wrong. Please try again.");
        }
    });

    return bot;
}

/** Split a long message into chunks at line boundaries */
function splitMessage(text: string, maxLength: number): string[] {
    const chunks: string[] = [];
    let remaining = text;

    while (remaining.length > 0) {
        if (remaining.length <= maxLength) {
            chunks.push(remaining);
            break;
        }

        // Find the last newline within the limit
        let splitIndex = remaining.lastIndexOf("\n", maxLength);
        if (splitIndex === -1 || splitIndex === 0) {
            splitIndex = maxLength;
        }

        chunks.push(remaining.slice(0, splitIndex));
        remaining = remaining.slice(splitIndex).trimStart();
    }

    return chunks;
}
