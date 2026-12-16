import { registerTool } from "./index.js";
import { researchImprovements } from "../skills/research/selfImprovement.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "reflect_improvements",
            description:
                "Trigger an AI self-reflection: analyze current capabilities and available tools, then suggest 3-5 concrete improvements to increase usefulness.",
            parameters: {
                type: "object",
                properties: {},
                required: [],
            },
        },
    },

    execute: async () => {
        try {
            const suggestions = await researchImprovements();
            return JSON.stringify({ suggestions: suggestions || null });
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
