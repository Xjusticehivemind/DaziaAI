import { registerTool } from "./index.js";
import fs from "node:fs/promises";
import path from "node:path";
const MAX_FILE_SIZE = 100 * 1024; // 100KB
registerTool({
    definition: {
        type: "function",
        function: {
            name: "read_file",
            description: "Read the contents of a text file. Maximum file size: 100KB.",
            parameters: {
                type: "object",
                properties: {
                    path: {
                        type: "string",
                        description: "Absolute or relative path to the file.",
                    },
                },
                required: ["path"],
            },
        },
    },
    execute: async (input) => {
        const filePath = path.resolve(input.path);
        try {
            const stats = await fs.stat(filePath);
            if (!stats.isFile()) {
                return JSON.stringify({ error: `"${filePath}" is not a file.` });
            }
            if (stats.size > MAX_FILE_SIZE) {
                return JSON.stringify({
                    error: `File too large (${(stats.size / 1024).toFixed(1)}KB). Max: ${MAX_FILE_SIZE / 1024}KB.`,
                });
            }
            const content = await fs.readFile(filePath, "utf-8");
            return JSON.stringify({
                path: filePath,
                size: stats.size,
                content,
            });
        }
        catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return JSON.stringify({ error: msg });
        }
    },
});
//# sourceMappingURL=read-file.js.map