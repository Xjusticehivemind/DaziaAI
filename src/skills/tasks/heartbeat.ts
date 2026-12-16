import { Bot } from "grammy";
import * as cron from "node-cron";
import { sendQuestion } from "../../skills/research/studyAssistant.js";
import { sendTaskReminders, scanTasks } from "../../skills/tasks/taskReminder.js";

const allowedChatId = 7651739007; // Your Telegram ID

let todayReminderJob: cron.ScheduledTask | null = null;
let tomorrowReminderJob: cron.ScheduledTask | null = null;
let morningBriefingJob: cron.ScheduledTask | null = null;
let endOfDayJob: cron.ScheduledTask | null = null;
let studyJob: cron.ScheduledTask | null = null;  // ← Add this line

export function startHeartbeat(bot: Bot) {
    console.log("💓 Starting heartbeat schedules...");
    
    // Today's tasks - every 3 hours (at 0, 3, 6, 9, 12, 15, 18, 21)
    todayReminderJob = cron.schedule("0 */3 * * *", async () => {
        console.log("⏰ [Scheduled] Today's task reminders...");
        try {
            await sendTaskReminders(bot, allowedChatId);
        } catch (error) {
            console.error("❌ Task reminder failed:", error);
        }
    });
    
    // Study question - every hour at the top of the hour
const studyJob = cron.schedule("0 * * * *", async () => {
    console.log("📚 [Scheduled] Study question...");
    try {
        await sendQuestion(bot, allowedChatId);
    } catch (error) {
        console.error("❌ Study question failed:", error);
    }
	});
    
    // Tomorrow's tasks - at 8:00 PM daily
    tomorrowReminderJob = cron.schedule("0 20 * * *", async () => {
        console.log("⏰ [Scheduled] Tomorrow's task reminders...");
        try {
            await sendTaskReminders(bot, allowedChatId);
        } catch (error) {
            console.error("❌ Tomorrow reminder failed:", error);
        }
    });
    
    // Morning briefing - at 8:00 AM daily
    morningBriefingJob = cron.schedule("0 8 * * *", async () => {
        console.log("🌅 [Scheduled] Morning briefing...");
        try {
            await sendTaskReminders(bot, allowedChatId);
        } catch (error) {
            console.error("❌ Morning briefing failed:", error);
        }
    });
    
    // End of Day Summary - at 10:00 PM daily
    endOfDayJob = cron.schedule("0 22 * * *", async () => {
        console.log("🌙 [Scheduled] End of day summary...");
        try {
            const tasks = await scanTasks();
            const completedToday = tasks.filter(t => t.status === "done" || t.status === "closed");
            const pending = tasks.filter(t => t.status !== "done" && t.status !== "closed");
            
            let message = "🌙 **End of Day Summary**\n\n";
            message += `✅ Completed today: ${completedToday.length}\n`;
            message += `📋 Still pending: ${pending.length}\n\n`;
            
            if (pending.length > 0) {
                message += "**Top priority for tomorrow:**\n";
                const urgent = pending.filter(t => t.dueDate === new Date().toISOString().split("T")[0]);
                urgent.slice(0, 3).forEach(t => {
                    message += `- ${t.title}\n`;
                });
                if (urgent.length === 0) {
                    message += "No urgent tasks for tomorrow. Enjoy your evening! 🎉\n";
                }
            }
            
            await bot.api.sendMessage(allowedChatId, message, { parse_mode: "Markdown" });
        } catch (error) {
            console.error("❌ End of day summary failed:", error);
        }
    });
    
    console.log("✅ Heartbeat schedules started");
    console.log(`  📋 Today's tasks: every 3 hours`);
    console.log(`  📋 Tomorrow's tasks: 8:00 PM daily`);
    console.log(`  🌅 Morning briefing: 8:00 AM daily`);
    console.log(`  🌙 End of day summary: 10:00 PM daily`);
    console.log(`  💬 Chat ID: ${allowedChatId}`);
}

export function stopHeartbeat() {
    console.log("💓 Stopping heartbeat schedules...");
    if (todayReminderJob) todayReminderJob.stop();
    if (tomorrowReminderJob) tomorrowReminderJob.stop();
    if (morningBriefingJob) morningBriefingJob.stop();
    if (endOfDayJob) endOfDayJob.stop();
    if (studyJob) studyJob.stop();
}

// Manual trigger for testing
export async function triggerTaskReminder(bot: Bot) {
    console.log("🔧 Manual trigger: Sending task reminders...");
    await sendTaskReminders(bot, allowedChatId);
}
