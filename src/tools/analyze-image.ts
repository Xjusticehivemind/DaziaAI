import { registerTool } from "./index.js";
import { analyzeImage } from "../core/llm.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "analyze_image",
            description:
                "Analyze an image file on disk using a vision-capable model. Returns a detailed description of what's in the image. Optionally accepts a custom prompt to guide the analysis.",
            parameters: {
                type: "object",
                properties: {
                    path: {
                        type: "string",
                        description: "Absolute or relative path to the image file (JPG, PNG, or WebP).",
                    },
                    prompt: {
                        type: "string",
                        description: "Optional guidance for the analysis (e.g. 'count the number of people', 'identify the car make and model').",
                    },
                },
                required: ["path"],
            },
        },
    },

    execute: async (input) => {
        try {
            const imagePath = input.path as string;
            const prompt = input.prompt as string | undefined;
            const analysis = await analyzeImage(imagePath, prompt);
            return JSON.stringify({ analysis });
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
