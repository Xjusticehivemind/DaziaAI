import * as fs from "fs";
import * as path from "path";
import { chat } from "../../core/llm.js";

export async function analyzeLatestJournal() {
    const journalPath = "/home/skynetmtrix/Obsidian Vault/Journal";
    
    if (!fs.existsSync(journalPath)) {
        console.log("⚠️ Journal folder not found");
        return null;
    }
    
    // Get the most recent journal file
    const files = fs.readdirSync(journalPath)
        .filter(f => f.endsWith(".md"))
        .sort()
        .reverse();
    
    if (files.length === 0) {
        console.log("⚠️ No journal entries found");
        return null;
    }
    
    const latestJournal = files[0];
    const content = fs.readFileSync(path.join(journalPath, latestJournal), "utf-8");
    
    // Use the LLM to generate feedback
    const response = await chat({
        messages: [
            { 
                role: "user", 
                content: `Here is my latest journal entry dated ${latestJournal.replace(".md", "")}. Please provide thoughtful feedback, insights, and any patterns you notice:\n\n${content}`
            }
        ]
    });
    
    return response.message.content;
}

export async function sendJournalFeedback(bot: any, chatId: number) {
    console.log("📓 Analyzing latest journal entry...");
    const feedback = await analyzeLatestJournal();
    
    if (feedback) {
        await bot.api.sendMessage(chatId, `📓 **Journal Feedback**\n\n${feedback}`, { parse_mode: "Markdown" });
    }
}
