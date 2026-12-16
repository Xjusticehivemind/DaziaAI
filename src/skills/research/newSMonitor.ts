import { chat } from "../../core/llm.js";

interface Interest {
    category: string;
    keywords: string[];
}

const interests: Interest[] = [
    { category: "AI", keywords: ["AI", "artificial intelligence", "LLM", "machine learning"] },
    { category: "Tech", keywords: ["technology", "startup", "innovation", "tech"] },
    { category: "Productivity", keywords: ["productivity", "automation", "workflow"] }
];

export async function fetchTrendingNews() {
    // Use a search tool or API to fetch news
    // For now, let's use the LLM to generate a summary
    const response = await chat({
        messages: [
            {
                role: "user",
                content: `Based on your knowledge, what are the top 5 trending news stories in these areas: ${interests.map(i => i.category).join(", ")}? Include brief summaries.`
            }
        ]
    });
    
    return response.message.content;
}

export async function sendNewsUpdate(bot: any, chatId: number) {
    console.log("📰 Fetching trending news...");
    try {
        const news = await fetchTrendingNews();
        await bot.api.sendMessage(chatId, `📰 **Trending News Update**\n\n${news}`, { 
            parse_mode: "Markdown" 
        });
    } catch (error) {
        console.error("❌ News fetch failed:", error);
    }
}
