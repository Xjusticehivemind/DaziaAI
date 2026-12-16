import { chat } from "../../core/llm.js";
import { getToolDefinitions } from "../../tools/index.js";

export async function researchImprovements() {
    console.log("🔍 Researching potential improvements...");
    
    const response = await chat({
        messages: [
            {
                role: "user",
                content: `Based on your current capabilities and available tools, research and suggest 3-5 concrete improvements or new features that would make you more useful. Consider:
1. New tools I should have access to
2. Better ways to organize information
3. Integration with other services
4. More efficient workflows
5. Better memory management

For each suggestion, provide:
- The improvement
- Why it's valuable
- What would be required to implement it
- Estimated effort (Low/Medium/High)`
            }
        ],
        tools: getToolDefinitions()
    });
    
    return response.message.content;
}

export async function suggestImprovements(bot: any, chatId: number) {
    console.log("💡 Generating self-improvement suggestions...");
    try {
        const suggestions = await researchImprovements();
        await bot.api.sendMessage(chatId, `💡 **AI Self-Improvement Suggestions**\n\n${suggestions}`, { 
            parse_mode: "Markdown" 
        });
    } catch (error) {
        console.error("❌ Self-improvement failed:", error);
    }
}
