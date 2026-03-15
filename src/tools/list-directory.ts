import { registerTool } from "./index.js";
import fs from "node:fs/promises";
import path from "node:path";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "list_directory",
            description:
                "List files and directories at a given path. Shows name, type (file/directory), and size.",
            parameters: {
                type: "object",
                properties: {
                    path: {
                        type: "string",
                        description: "Absolute or relative path to the directory.",
                    },
                },
                required: ["path"],
            },
        },
    },

    execute: async (input) => {
        const dirPath = path.resolve(input.path as string);

        try {
            const entries = await fs.readdir(dirPath, { withFileTypes: true });

            const items = await Promise.all(
                entries.slice(0, 100).map(async (entry) => {
                    const fullPath = path.join(dirPath, entry.name);
                    const type = entry.isDirectory() ? "directory" : "file";

                    let size: number | undefined;
                    if (entry.isFile()) {
                        try {
                            const stats = await fs.stat(fullPath);
                            size = stats.size;
                        } catch {
                            // skip
                        }
                    }

                    return { name: entry.name, type, size };
                })
            );

            return JSON.stringify({
                path: dirPath,
                count: entries.length,
                items,
                truncated: entries.length > 100,
            });
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return JSON.stringify({ error: msg });
        }
    },
});
