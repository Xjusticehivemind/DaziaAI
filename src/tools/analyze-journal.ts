import { registerTool } from "./index.js";
import { analyzeLatestJournal } from "../skills/personal/journalAnalyzer.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "analyze_journal",
            description:
                "Read the most recent journal entry from the Obsidian vault and generate thoughtful feedback, insights, and pattern analysis using an LLM.",
            parameters: {
                type: "object",
                properties: {},
                required: [],
            },
        },
    },

    execute: async () => {
        try {
            const feedback = await analyzeLatestJournal();
            if (!feedback) {
                return JSON.stringify({
                    status: "no_journal_found",
                    message: "No journal entries found in /home/skynetmtrix/Obsidian Vault/Journal/",
                });
            }
            return JSON.stringify({ feedback });
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
