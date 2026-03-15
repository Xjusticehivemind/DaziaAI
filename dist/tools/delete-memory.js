import { registerTool } from "./index.js";
import { deleteMemory } from "../memory.js";
registerTool({
    definition: {
        type: "function",
        function: {
            name: "delete_memory",
            description: "Delete a specific memory by its ID. Use when the user asks to forget something or correct outdated information.",
            parameters: {
                type: "object",
                properties: {
                    id: {
                        type: "number",
                        description: "The ID of the memory to delete.",
                    },
                },
                required: ["id"],
            },
        },
    },
    execute: async (input) => {
        const id = input.id;
        const deleted = deleteMemory(id);
        if (deleted) {
            return JSON.stringify({ status: "deleted", id });
        }
        else {
            return JSON.stringify({ status: "not_found", message: `No memory found with ID ${id}.` });
        }
    },
});
//# sourceMappingURL=delete-memory.js.map