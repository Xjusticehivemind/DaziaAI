import { registerTool } from "./index.js";
import fs from "node:fs/promises";
import path from "node:path";
registerTool({
    definition: {
        type: "function",
        function: {
            name: "write_file",
            description: "Write content to a file. Creates parent directories if needed. Overwrites existing content.",
            parameters: {
                type: "object",
                properties: {
                    path: {
                        type: "string",
                        description: "Absolute or relative path to the file.",
                    },
                    content: {
                        type: "string",
                        description: "Content to write to the file.",
                    },
                },
                required: ["path", "content"],
            },
        },
    },
    execute: async (input) => {
        const filePath = path.resolve(input.path);
        const content = input.content;
        try {
            // Auto-create parent directories
            await fs.mkdir(path.dirname(filePath), { recursive: true });
            await fs.writeFile(filePath, content, "utf-8");
            return JSON.stringify({
                status: "written",
                path: filePath,
                bytes: Buffer.byteLength(content, "utf-8"),
            });
        }
        catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return JSON.stringify({ error: msg });
        }
    },
});
//# sourceMappingURL=write-file.js.map