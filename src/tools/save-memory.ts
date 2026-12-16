import { registerTool } from "./index.js";
import { saveMemory } from "../core/memory.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "save_memory",
            description:
                "Save a fact, preference, or note to persistent memory. Use this proactively when the user shares personal information, preferences, important facts, or anything worth remembering across conversations.",
            parameters: {
                type: "object",
                properties: {
                    content: {
                        type: "string",
                        description: "The content to remember. Write as a clear, self-contained statement (e.g., \"User's name is Alex\", \"User prefers dark mode\").",
                    },
                    category: {
                        type: "string",
                        enum: ["fact", "preference", "note", "task"],
                        description: "Category of the memory. Defaults to 'note'.",
                    },
                },
                required: ["content"],
            },
        },
    },

    execute: async (input) => {
        const content = input.content as string;
        const category = (input.category as string) || "note";

        const memory = saveMemory(content, category);

        return JSON.stringify({
            status: "saved",
            id: memory.id,
            content: memory.content,
            category: memory.category,
        });
    },
});
