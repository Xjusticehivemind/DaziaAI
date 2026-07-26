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
            // Use the service name defined in docker-compose.yml
            const url = `http://searxng:8080/search?q=${encodeURIComponent(query)}&format=json`;
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const data = await response.json() as any;
            const results = (data.results || []).slice(0, 5).map((r: any) => 
                `Title: ${r.title}\nURL: ${r.url}\nSnippet: ${r.content || ""}`
            ).join("\n\n");
            
            return results || "No results found.";
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return `Error performing web search: ${msg} (Make sure SearXNG service is running)`;
        }
    },
});
