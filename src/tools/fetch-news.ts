import { registerTool } from "./index.js";
import { fetchTrendingNews } from "../skills/research/newSMonitor.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "fetch_news",
            description:
                "Fetch trending news stories in the categories of AI, Technology, and Productivity. Returns a curated summary of the top current stories.",
            parameters: {
                type: "object",
                properties: {},
                required: [],
            },
        },
    },

    execute: async () => {
        try {
            const news = await fetchTrendingNews();
            return JSON.stringify({ news: news || null });
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
