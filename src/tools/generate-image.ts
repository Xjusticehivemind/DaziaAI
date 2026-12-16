import { registerTool } from "./index.js";
import { config } from "../core/config.js";
import fs from "node:fs";
import path from "node:path";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "generate_image",
            description:
                "Generate an image from a text prompt using an image-generation model (e.g. Gemini 2.5 Flash Image / Nano Banana). Saves the image to disk and returns the file path.",
            parameters: {
                type: "object",
                properties: {
                    prompt: {
                        type: "string",
                        description: "A detailed text description of the image to generate.",
                    },
                    width: {
                        type: "number",
                        description: "Image width in pixels (default 1024, multiples of 8 preferred).",
                    },
                    height: {
                        type: "number",
                        description: "Image height in pixels (default 1024, multiples of 8 preferred).",
                    },
                },
                required: ["prompt"],
            },
        },
    },

    execute: async (input) => {
        const prompt = input.prompt as string;
        const width = (input.width as number) | 0 || 1024;
        const height = (input.height as number) | 0 || 1024;

        try {
            const response = await fetch(`${config.openRouterBaseUrl}/images/generations`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${config.openRouterApiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: config.imageModel || "antigravity/gemini-3.1-flash-image",
                    prompt,
                    n: 1,
                    size: `${width}x${height}`,
                }),
            });

            if (!response.ok) {
                const body = await response.text();
                return JSON.stringify({
                    error: `HTTP ${response.status}: ${body.slice(0, 500)}`,
                });
            }

            const data = (await response.json()) as any;

            if (data.error) {
                return JSON.stringify({
                    error: data.error.message || JSON.stringify(data.error),
                });
            }

            const b64 = data.data?.[0]?.b64_json;
            if (!b64) {
                return JSON.stringify({ error: "No image data in response", raw: JSON.stringify(data).slice(0, 500) });
            }

            const imageData = Buffer.from(b64, "base64");

            // Save to data/generated/
            const outputDir = path.join(process.cwd(), "data", "generated");
            fs.mkdirSync(outputDir, { recursive: true });

            const filename = `img_${Date.now()}.png`;
            const filePath = path.join(outputDir, filename);
            fs.writeFileSync(filePath, imageData);

            return JSON.stringify({
                status: "success",
                path: filePath,
                filename,
                bytes: imageData.length,
                revised_prompt: data.data?.[0]?.revised_prompt || null,
            });
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
