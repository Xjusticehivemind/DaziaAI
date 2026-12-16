import { registerTool } from "./index.js";
import { listMemories } from "../core/memory.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "list_memories",
            description:
                "List recent memories, optionally filtered by category (fact, preference, note, task).",
            parameters: {
                type: "object",
                properties: {
                    category: {
                        type: "string",
                        enum: ["fact", "preference", "note", "task"],
                        description: "Filter by category. If omitted, returns all categories.",
                    },
                    limit: {
                        type: "number",
                        description: "Maximum number of memories to return. Defaults to 10.",
                    },
                },
                required: [],
            },
        },
    },

    execute: async (input) => {
        const category = input.category as string | undefined;
        const limit = (input.limit as number) || 10;

        const results = listMemories(category, limit);

        if (results.length === 0) {
            return JSON.stringify({ results: [], message: "No memories found." });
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
