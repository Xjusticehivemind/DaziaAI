import { registerTool } from "./index.js";
import fs from "node:fs/promises";
import path from "node:path";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "read_pdf",
            description:
                "Extract text content from a PDF file. Returns the full text, page count, and metadata. Useful for reading documents, reports, manuals, etc.",
            parameters: {
                type: "object",
                properties: {
                    path: {
                        type: "string",
                        description: "Absolute or relative path to the PDF file.",
                    },
                    max_pages: {
                        type: "number",
                        description:
                            "Maximum number of pages to extract (from the start). Defaults to all pages.",
                    },
                },
                required: ["path"],
            },
        },
    },

    execute: async (input) => {
        const filePath = path.resolve(input.path as string);
        const maxPages = input.max_pages as number | undefined;

        try {
            const dataBuffer = await fs.readFile(filePath);

            // Dynamic import for pdf-parse
            const pdfParseModule = await import("pdf-parse");
            const pdfParse = (pdfParseModule as any).default ?? pdfParseModule;
            const options: Record<string, unknown> = {};

            if (maxPages) {
                options.max = maxPages;
            }

            const data = await pdfParse(dataBuffer, options);

            // Truncate very long PDFs to avoid blowing up context
            const MAX_CHARS = 12000;
            const text = data.text.length > MAX_CHARS
                ? data.text.slice(0, MAX_CHARS) + `\n\n... (truncated — ${data.text.length} total chars, use max_pages to read in chunks)`
                : data.text;

            return JSON.stringify({
                status: "success",
                path: filePath,
                pages: data.numpages,
                title: data.info?.Title || null,
                author: data.info?.Author || null,
                text,
            });
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return JSON.stringify({ error: msg, path: filePath });
        }
    },
});
