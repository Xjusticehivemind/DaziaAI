import OpenAI from "openai";
import { config } from "./config.js";
import type {
    ChatCompletionMessageParam,
    ChatCompletionTool,
    ChatCompletionMessage,
} from "openai/resources/chat/completions.js";
import * as fs from "fs";
import * as path from "path";
import { getCurrentTime } from "../tools/get-current-time.js";

// Add this function
export function getTimeContext(): string {
    const time = getCurrentTime();
    return `Current date and time: ${time.date} at ${time.time} ${time.timezone}`;
}

// ─── Cloud / Proxy client ──────────────────────────────────
const cloudClient = new OpenAI({
    baseURL: config.openRouterBaseUrl,
    apiKey: config.openRouterApiKey,
    defaultHeaders: {
        "HTTP-Referer": "https://github.com/gravity-claw",
        "X-Title": "Gravity Claw",
    },
});

// ─── Ollama client (kept for optional local fallback) ──────────
const localClient = config.ollamaModel
    ? new OpenAI({
        baseURL: config.ollamaBaseUrl || "http://localhost:11434/v1",
        apiKey: "ollama",
    })
    : null;

if (localClient) {
    console.log(`  🦙 Ollama: enabled (model: ${config.ollamaModel})`);
} else {
    console.log(`  🦙 Ollama: disabled (available for future rollback)`);
}

const DEFAULT_SYSTEM_PROMPT = `You are Dazia, a Master Orchestrator AI running on Telegram. Your primary function is to analyze the user's input and determine the best course of action.`;

/** Dynamically load the system prompt from Obsidian Vault or project root */
export function getSystemPrompt(): string {
    let prompt = "";
    const obsidianPromptPath = "/home/skynetmtrix/Obsidian Vault/Skill_SummaryBot/Master_System_Prompt.md";
    const projectPromptPath = path.resolve(process.cwd(), "Master_System_Prompt.md");

    if (fs.existsSync(obsidianPromptPath)) {
        prompt = fs.readFileSync(obsidianPromptPath, "utf-8");
    } else if (fs.existsSync(projectPromptPath)) {
        prompt = fs.readFileSync(projectPromptPath, "utf-8");
    } else {
        prompt = DEFAULT_SYSTEM_PROMPT;
    }
    
    // Inject current time
    const timeContext = getTimeContext();
    prompt += `\n\n## ⏰ CURRENT TIME\n${timeContext}\n\n**IMPORTANT:** Always use the get_current_time tool for accurate time. Never guess or use hardcoded dates.`;
    
    return prompt;
}

export type { ChatCompletionMessageParam, ChatCompletionTool, ChatCompletionMessage };

export interface ChatOptions {
    messages: ChatCompletionMessageParam[];
    tools?: ChatCompletionTool[];
    memoryContext?: string;
}

export interface ChatResponse {
    message: ChatCompletionMessage;
    finishReason: string | null;
}

/** Main chat function - routes to appropriate provider */
export async function chat(options: ChatOptions): Promise<ChatResponse> {
    if (config.model.startsWith("ollama/")) {
        return chatLocal(options);
    }
    return cloudChat(options);
}

/** Chat via OpenRouter cloud with timeout protection and Ollama fallback */
export async function cloudChat(options: ChatOptions): Promise<ChatResponse> {
    let systemContent = getSystemPrompt();

    if (options.memoryContext) {
        systemContent += `\n\n--- Recent Memories ---\n${options.memoryContext}`;
    }

    console.log(`  ☁️ Using OpenRouter model: ${config.model}`);

    try {
        const response = await Promise.race([
            cloudClient.chat.completions.create({
                model: config.model,
                max_tokens: 4096,
                messages: [
                    { role: "system", content: systemContent },
                    ...options.messages,
                ],
                tools: options.tools && options.tools.length > 0 ? options.tools : undefined,
            }),
            new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error("Cloud LLM request timed out after 60s")), 60_000)
            ),
        ]);

        const choice = response.choices[0];
        if (!choice) {
            throw new Error("No response from cloud LLM");
        }

        return {
            message: choice.message,
            finishReason: choice.finish_reason,
        };
    } catch (error: any) {
        console.error(`  ❌ Cloud LLM (${config.model}) failed:`, error?.message || error);
        if (isOllamaAvailable()) {
            console.log(`  🔄 Falling back to Ollama (${config.ollamaModel})`);
            return chatLocal(options);
        }
        console.log(`  🔄 Ollama fallback not available. Re-throwing error.`);
        throw error;
    }
}

/** Chat via Ollama (local) */
export async function chatLocal(options: ChatOptions): Promise<ChatResponse> {
    if (!localClient || !config.ollamaModel) {
        throw new Error("Ollama not configured. Set OLLAMA_MODEL in .env to enable local inference.");
    }

    let systemContent = getSystemPrompt();

    if (options.memoryContext) {
        systemContent += `\n\n--- Recent Memories ---\n${options.memoryContext}`;
    }

    console.log(`  🦙 Using Ollama model: ${config.ollamaModel}`);

    try {
        const response = await Promise.race([
            localClient.chat.completions.create({
                model: config.ollamaModel,
                messages: [
                    { role: "system", content: systemContent },
                    ...options.messages,
                ],
                tools: options.tools && options.tools.length > 0 ? options.tools : undefined,
            }),
            new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error("Local LLM request timed out after 120s")), 120_000)
            ),
        ]);

        const choice = response.choices[0];
        if (!choice) {
            throw new Error("No response from local LLM");
        }

        return {
            message: choice.message,
            finishReason: choice.finish_reason,
        };
    } catch (error: any) {
        console.error(`  ❌ Local LLM (${config.ollamaModel}) failed:`, error?.message || error);
        throw error;
    }
}

export function isOllamaAvailable(): boolean {
    return localClient !== null && config.ollamaModel !== null;
}

/** Analyze an image file using a vision-capable model via the cloud provider. */
export async function analyzeImage(imagePath: string, prompt?: string): Promise<string> {
    if (!fs.existsSync(imagePath)) {
        throw new Error(`Image file not found: ${imagePath}`);
    }

    const imageBuffer = fs.readFileSync(imagePath);
    const base64 = imageBuffer.toString("base64");
    const ext = path.extname(imagePath).toLowerCase();
    const mimeType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    const dataUrl = `data:${mimeType};base64,${base64}`;

    const analysisPrompt = prompt || "Describe what you see in this image in detail.";

    const response = await cloudClient.chat.completions.create({
        model: config.model,
        max_tokens: 4096,
        messages: [
            {
                role: "user",
                content: [
                    { type: "text", text: analysisPrompt },
                    { type: "image_url", image_url: { url: dataUrl } },
                ] as any,
            },
        ],
    });

    const choice = response.choices[0];
    if (!choice) {
        throw new Error("No response from vision model");
    }

    return choice.message.content || "No analysis available.";
}
