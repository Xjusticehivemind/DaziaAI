import { registerTool } from "./index.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "web_reader",
            description: "Read a webpage and extract its content as clean Markdown using Crawl4AI. Supports JavaScript rendering.",
            parameters: {
                type: "object",
                properties: {
                    url: {
                        type: "string",
                        description: "The URL of the webpage to read.",
                    },
                },
                required: ["url"],
            },
        },
    },

    execute: async (input) => {
        const targetUrl = input.url as string;
        try {
            // Crawl4AI runs on localhost:3100 (port-mapped from the container)
            // The bot container uses network_mode: host, so Docker-internal service
            // names (e.g. "crawl4ai:3100") don't resolve — use localhost instead.
            const crawlUrl = `http://localhost:3100/crawl?url=${encodeURIComponent(targetUrl)}`;
            const response = await fetch(crawlUrl);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const data = await response.json() as any;
            return data.markdown || data.content || "No content extracted.";
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return `Error reading webpage: ${msg} (Make sure Crawl4AI service is running)`;
        }
    },
});
