import { registerTool } from "./index.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "web_search",
            description: "Search the web for information using SearXNG. Returns top results with titles, URLs, and snippets.",
            parameters: {
                type: "object",
                properties: {
                    query: {
                        type: "string",
                        description: "The search query.",
                    },
                },
                required: ["query"],
            },
        },
    },

    execute: async (input) => {
        const query = input.query as string;
        try {
            // SearXNG is port-mapped to localhost:8888 in docker-compose.yml.
            // The bot container uses network_mode: host, so Docker-internal service
            // names (e.g. "dazia-searxng:8080") don't resolve — use localhost instead.
            const url = `http://localhost:8888/search?q=${encodeURIComponent(query)}&format=json`;
            
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const data = await response.json() as any;

            const results = (data.results || []).slice(0, 3).map((r: any) => 
                `- ${r.title}: ${r.content ? r.content.slice(0, 150) : ""}`
            ).join("\n");
            
            return results || "No results found.";
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return `Error performing web search: ${msg} (Make sure SearXNG service is running)`;
        }
    },
});
