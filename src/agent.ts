import { chat, chatLocal, isOllamaAvailable } from "./llm.js";
import type { ChatCompletionMessageParam, ChatCompletionMessageFunctionToolCall } from "openai/resources/chat/completions/completions.js";
import { getTool, getToolDefinitions } from "./tools/index.js";
import { config } from "./config.js";
import { getRecentMemories } from "./memory.js";

// ─── Smart routing: decide which model to use ──────────
// Complex patterns that should always use Claude (paid)
const COMPLEX_PATTERNS = [
    /\bn8n\b/i,
    /\bworkflow\b/i,
    /\bdeploy\b/i,
    /\bbuild\b.*\b(agent|automation|pipeline)\b/i,
    /\bmcp\b/i,
    /\bshell\b/i,
    /\bcurl\b/i,
    /\bdocker\b/i,
    /\bjson\b/i,
    /\bwrite.?file\b/i,
    /\brun.?shell\b/i,
    /\bscript\b/i,
    /\bcode\b/i,
    /\bprogram\b/i,
    /\bcreate.*\b(file|project|app)\b/i,
    /\bpdf\b/i,
];

function shouldUseCloud(message: string): boolean {
    // If Ollama isn't available, always use cloud
    if (!isOllamaAvailable()) return true;

    // Check if the message matches any complex patterns
    return COMPLEX_PATTERNS.some(pattern => pattern.test(message));
}

/**
 * Run the agentic tool loop:
 *   1. Determine model routing (local vs cloud)
 *   2. Fetch recent memories for context
 *   3. Send user message + tools to LLM
 *   4. If LLM requests tool calls → execute them → feed results back
 *   5. Repeat until LLM returns a final text answer or max iterations hit
 */
// ─── Conversation History ─────────────────────────────
const CONVERSATION_HISTORY: ChatCompletionMessageParam[] = [];
const MAX_HISTORY = 20;

export async function runAgentLoop(userMessage: string): Promise<string> {
    const useCloud = shouldUseCloud(userMessage);
    const modelLabel = useCloud ? "☁️ Cloud" : "🦙 Local";
    console.log(`  ${modelLabel} model selected`);

    // Add user message to history and prune if necessary
    CONVERSATION_HISTORY.push({ role: "user", content: userMessage });
    if (CONVERSATION_HISTORY.length > MAX_HISTORY) {
        CONVERSATION_HISTORY.splice(0, CONVERSATION_HISTORY.length - MAX_HISTORY);
    }

    // Start with the conversation history
    const messages: ChatCompletionMessageParam[] = [...CONVERSATION_HISTORY];
    const tools = getToolDefinitions();

    // Fetch recent memories for context injection
    const recentMemories = getRecentMemories(20);
    let memoryContext: string | undefined;

    if (recentMemories.length > 0) {
        memoryContext = recentMemories
            .map((m) => `[${m.category}] ${m.content} (id:${m.id})`)
            .join("\n");
        console.log(`  🧠 Injecting ${recentMemories.length} recent memories as context`);
    }

    // Choose the chat function based on routing
    const chatFn = useCloud ? chat : chatLocal;

    // For local model, only pass lightweight tools (full toolset overwhelms small models)
    const LOCAL_TOOL_NAMES = new Set([
        "get_current_time", "save_memory", "search_memory",
        "list_memories", "delete_memory", "list_directory",
    ]);
    const activeTools = useCloud ? tools : tools.filter(
        (t) => t.type === "function" && LOCAL_TOOL_NAMES.has(t.function.name)
    );

    for (let iteration = 0; iteration < config.maxIterations; iteration++) {
        console.log(`  ⚙️  Agent loop iteration ${iteration + 1}`);

        let response;
        try {
            response = await chatFn({ messages, tools: activeTools, memoryContext });
        } catch (error) {
            // If Ollama fails, fall back to cloud
            if (!useCloud) {
                const errMsg = error instanceof Error ? error.message : String(error);
                console.warn(`  ⚠️ Ollama failed (${errMsg}), falling back to cloud`);
                try {
                    response = await chat({ messages, tools, memoryContext });
                } catch (cloudError) {
                    throw cloudError;
                }
            } else {
                throw error;
            }
        }

        // If the model didn't request any tool calls, we're done
        if (response.finishReason !== "tool_calls" || !response.message.tool_calls?.length) {
            const finalResponse = response.message.content?.trim() || "_(no response)_";
            CONVERSATION_HISTORY.push({ role: "assistant", content: finalResponse });
            if (CONVERSATION_HISTORY.length > MAX_HISTORY) {
                CONVERSATION_HISTORY.splice(0, CONVERSATION_HISTORY.length - MAX_HISTORY);
            }
            return finalResponse;
        }

        // Model wants to use tools — add assistant message with tool calls
        messages.push(response.message);

        // Execute each tool call and add results
        for (const toolCall of response.message.tool_calls) {
            // Skip non-function tool calls
            if (toolCall.type !== "function") continue;

            const fnCall = toolCall as ChatCompletionMessageFunctionToolCall;
            const fnName = fnCall.function.name;
            let args: Record<string, unknown> = {};

            try {
                args = JSON.parse(fnCall.function.arguments || "{}");
            } catch {
                console.error(`  ❌ Failed to parse args for ${fnName}`);
            }

            console.log(`  🔧 Tool call: ${fnName}(${JSON.stringify(args)})`);

            const tool = getTool(fnName);
            if (!tool) {
                messages.push({
                    role: "tool",
                    tool_call_id: fnCall.id,
                    content: `Error: Unknown tool "${fnName}"`,
                });
                continue;
            }

            try {
                const result = await tool.execute(args);
                console.log(`  ✅ Tool result: ${result.slice(0, 200)}`);
                messages.push({
                    role: "tool",
                    tool_call_id: fnCall.id,
                    content: result,
                });
            } catch (error) {
                const errMsg = error instanceof Error ? error.message : String(error);
                console.error(`  ❌ Tool error: ${errMsg}`);
                messages.push({
                    role: "tool",
                    tool_call_id: fnCall.id,
                    content: `Error: ${errMsg}`,
                });
            }
        }
    }

    const fallbackResponse = "⚠️ Agent reached maximum iteration limit. Please try a simpler request.";
    CONVERSATION_HISTORY.push({ role: "assistant", content: fallbackResponse });
    if (CONVERSATION_HISTORY.length > MAX_HISTORY) {
        CONVERSATION_HISTORY.splice(0, CONVERSATION_HISTORY.length - MAX_HISTORY);
    }
    return fallbackResponse;
}
