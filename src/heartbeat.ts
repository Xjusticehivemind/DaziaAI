import cron, { type ScheduledTask } from "node-cron";
import type { Bot } from "grammy";
import { config } from "./config.js";
import { runAgentLoop } from "./agent.js";
import { listMemories } from "./memory.js";

const activeTasks: ScheduledTask[] = [];

const MORNING_PROMPT = `Generate a concise morning briefing for the user. Include:
1. A friendly greeting with the current day and time
2. Any pending tasks or reminders from the user's memories (provided below)
3. A brief motivational or interesting note to start the day

Keep it under 200 words. Be warm but concise.`;

const CHECKIN_PROMPT = `Quick check-in with the user. Be very brief (1-3 sentences).
Mention anything from their recent memories that might be relevant right now.
Don't repeat the morning briefing — just a light nudge.`;

/**
 * Start the heartbeat scheduler.
 * Sends proactive messages to the first whitelisted user.
 */
export function startHeartbeat(bot: Bot): void {
    if (!config.heartbeatEnabled) {
        console.log("  💓 Heartbeat: disabled");
        return;
    }

    const chatId = config.allowedUserIds[0];
    if (!chatId) {
        console.error("  ❌ Heartbeat: no user IDs configured");
        return;
    }

    // ─── Morning briefing ────────────────────────────────
    if (config.heartbeatMorningCron) {
        if (!cron.validate(config.heartbeatMorningCron)) {
            console.error(`  ❌ Heartbeat: invalid morning cron "${config.heartbeatMorningCron}"`);
        } else {
            const morningJob = cron.schedule(config.heartbeatMorningCron, async () => {
                await sendProactiveMessage(bot, chatId, MORNING_PROMPT, "🌅 Morning Briefing");
            });
            activeTasks.push(morningJob);
            console.log(`  💓 Morning briefing: ${config.heartbeatMorningCron}`);
        }
    }

    // ─── Periodic check-in ───────────────────────────────
    if (config.heartbeatCheckinCron) {
        if (!cron.validate(config.heartbeatCheckinCron)) {
            console.error(`  ❌ Heartbeat: invalid check-in cron "${config.heartbeatCheckinCron}"`);
        } else {
            const checkinJob = cron.schedule(config.heartbeatCheckinCron, async () => {
                await sendProactiveMessage(bot, chatId, CHECKIN_PROMPT, "💬 Check-in");
            });
            activeTasks.push(checkinJob);
            console.log(`  💓 Periodic check-in: ${config.heartbeatCheckinCron}`);
        }
    }

    if (activeTasks.length === 0) {
        console.log("  💓 Heartbeat: enabled but no schedules configured");
    }
}

/** Stop all heartbeat cron jobs */
export function stopHeartbeat(): void {
    for (const task of activeTasks) {
        task.stop();
    }
    activeTasks.length = 0;
}

/** Generate and send a proactive message */
async function sendProactiveMessage(
    bot: Bot,
    chatId: number,
    prompt: string,
    label: string,
): Promise<void> {
    console.log(`\n💓 [${label}] Generating proactive message...`);

    try {
        // Gather task memories for context
        const tasks = listMemories("task", 5);
        const notes = listMemories("note", 3);

        let contextPrompt = prompt;
        if (tasks.length > 0 || notes.length > 0) {
            const memoryLines = [
                ...tasks.map((m) => `[task] ${m.content}`),
                ...notes.map((m) => `[note] ${m.content}`),
            ].join("\n");
            contextPrompt += `\n\nUser's recent memories:\n${memoryLines}`;
        }

        const response = await runAgentLoop(contextPrompt);

        // Send to Telegram with Markdown fallback
        try {
            await bot.api.sendMessage(chatId, response, { parse_mode: "Markdown" });
            console.log(`  ✅ [${label}] Sent to ${chatId}`);
        } catch (markdownErr) {
            console.warn(`  ⚠️ [${label}] Markdown parse failed, retrying plain text...`);
            await bot.api.sendMessage(chatId, response);
            console.log(`  ✅ [${label}] Sent (plain text) to ${chatId}`);
        }
    } catch (error) {
        console.error(`  ❌ [${label}] Failed:`, error);
    }
}
