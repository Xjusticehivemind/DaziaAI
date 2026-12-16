import { registerTool } from "./index.js";
import { searchMemories } from "../core/memory.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "search_memory",
            description:
                "Full-text search across all saved memories. Use this when the user asks about something that may have been previously discussed or saved.",
            parameters: {
                type: "object",
                properties: {
                    query: {
                        type: "string",
                        description: "Search query — keywords or phrases to match against saved memories.",
                    },
                    limit: {
                        type: "number",
                        description: "Maximum number of results to return. Defaults to 5.",
                    },
                },
                required: ["query"],
            },
        },
    },

    execute: async (input) => {
        const query = input.query as string;
        const limit = (input.limit as number) || 5;

        const results = searchMemories(query, limit);

        if (results.length === 0) {
            return JSON.stringify({ results: [], message: "No matching memories found." });
        }

        return JSON.stringify({
            results: results.map((m) => ({
                id: m.id,
                content: m.content,
                category: m.category,
                created_at: m.created_at,
            })),
            count: results.length,
        });
    },
});
