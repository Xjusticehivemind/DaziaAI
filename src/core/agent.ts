import OpenAI from "openai";
import { chat, chatLocal } from "./llm.js";
import type { ChatCompletionMessageParam, ChatCompletionChunk } from "openai/resources/chat/completions/completions.js";
import { getTool, getToolDefinitions } from "../tools/index.js";
import { formatToolResult } from "./tool-formatter.js";
import { config } from "./config.js";
import { getCurrentTime } from "../tools/get-current-time.js";
import {
    getRecentMemories,
    saveConversationTurn,
    loadConversationHistory,
    trimConversationHistory,
} from "./memory.js";

const CONVERSATION_SESSION_ID = "default";
const MAX_HISTORY = 20;

// CRITICAL RULE: You CANNOT fetch workflows from URLs. All workflows are stored in n8n and accessed via n8n-mcp tools. NEVER use web_search or web_reader for workflows.

// ─── Helper: Chat with a specific model (with tool execution support) ───
async function chatWithModel(options: { 
    messages: ChatCompletionMessageParam[]; 
    model: string;
    tools?: ReturnType<typeof getToolDefinitions>;
}): Promise<any> {
    console.log(`  🔍 ChatWithModel using: ${options.model}`);

    if (options.model.startsWith("ollama/")) {
        console.log(`  🦙 Routing to Ollama directly`);
        try {
            return await chatLocal({ messages: options.messages, tools: options.tools });
        } catch (error: any) {
            console.error(`  ❌ Ollama model ${options.model} failed:`, error?.message || error);
            console.log(`  🔄 Falling back to default model: ${config.model}`);
            return chat({ messages: options.messages, tools: options.tools });
        }
    }

    const client = new OpenAI({
        baseURL: config.openRouterBaseUrl,
        apiKey: config.openRouterApiKey,
        defaultHeaders: {
            "HTTP-Referer": "https://github.com/gravity-claw",
            "X-Title": "Dazia AI Agent",
        },
    });

    try {
        const response = await Promise.race([
            client.chat.completions.create({
                model: options.model,
                max_tokens: 4096,
                messages: options.messages,
                ...(options.tools?.length ? { tools: options.tools as any } : {}),
            }),
            new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error("LLM request timed out after 60s")), 60_000)
            ),
        ]);

        const choice = response.choices[0];
        if (!choice) {
            throw new Error("No response from LLM");
        }

        return {
            message: choice.message,
            finishReason: choice.finish_reason,
        };
    } catch (error: any) {
        console.error(`  ❌ Model ${options.model} failed:`, error?.message || error);
        console.log(`  🔄 Falling back to default model: ${config.model}`);
        return chat({ messages: options.messages, tools: options.tools });
    }
}

/**
 * Helper to execute tools when an agent requests them.
 * Returns error tracking info so callers can detect stuck loops.
 */
async function executeToolCalls(
    toolCalls: any[],
    messages: ChatCompletionMessageParam[]
): Promise<{ hasErrors: boolean; errorDetails: string[] }> {
    const errors: string[] = [];

    for (const toolCall of toolCalls) {
        if (toolCall.type !== "function") continue;

        const fnName = toolCall.function.name;
        let args: Record<string, unknown> = {};

        try {
            args = JSON.parse(toolCall.function.arguments || "{}");
        } catch {
            console.error(`  ❌ Failed to parse args for ${fnName}`);
            errors.push(`${fnName}: failed to parse arguments`);
            messages.push({
                role: "tool",
                tool_call_id: toolCall.id,
                content: `Error: Failed to parse arguments for ${fnName}`,
            });
            continue;
        }

        console.log(`  🔧 Tool call: ${fnName}(${JSON.stringify(args)})`);

        const tool = getTool(fnName);
        if (!tool) {
            errors.push(`Unknown tool: ${fnName}`);
            messages.push({
                role: "tool",
                tool_call_id: toolCall.id,
                content: `Error: Unknown tool "${fnName}"`,
            });
            continue;
        }

        try {
            const result = await tool.execute(args);
            const formatted = formatToolResult(fnName, result);
            console.log(`  ✅ Tool result: ${formatted.slice(0, 200)}`);

            // Detect error JSON in tool results
            try {
                const parsed = JSON.parse(result);
                if (parsed && typeof parsed === "object" && "error" in parsed) {
                    errors.push(`${fnName}: ${parsed.error}`);
                }
            } catch {
                // Not JSON or has no error field — treat as success
            }

            messages.push({
                role: "tool",
                tool_call_id: toolCall.id,
                content: formatted,
            });
        } catch (error) {
            const errMsg = error instanceof Error ? error.message : String(error);
            console.error(`  ❌ Tool error: ${errMsg}`);
            errors.push(`${fnName}: ${errMsg}`);
            messages.push({
                role: "tool",
                tool_call_id: toolCall.id,
                content: `Error: ${errMsg}`,
            });
        }
    }

    return { hasErrors: errors.length > 0, errorDetails: errors };
}

/**
 * Route user requests to specialized agents based on content
 */
async function routeToAgent(userMessage: string): Promise<"workflow" | "tasks" | "general"> {
    const routingPrompt = `
    Based on this user request, determine which agent should handle it.
    
    Agent Categories:
    - "workflow": For n8n workflows, automation, APIs, code generation, integrations
    - "tasks": For calendar management, task management, Obsidian vault operations, reminders
    - "general": For everything else (conversation, questions, etc.)
    
    Request: "${userMessage}"
    
    Respond with ONLY one word: "workflow", "tasks", or "general".
    `;
    
    try {
        console.log(`  🧠 Routing with model: ${config.masterModel}`);
        const response = await chatWithModel({
            messages: [{ role: "user", content: routingPrompt }],
            model: config.masterModel,
        });
        const decision = response.message.content?.trim().toLowerCase() || "general";
        
        if (decision === "workflow" || decision === "tasks") {
            console.log(`  🎯 Routed to: ${decision} agent`);
            return decision;
        }
        console.log(`  🎯 Routed to: general agent`);
        return "general";
    } catch (error) {
        console.error("  ❌ Routing failed, falling back to general:", error);
        return "general";
    }
}

/**
 * Workflow Builder Agent - specializes in n8n workflows
 */
async function workflowAgent(userMessage: string): Promise<string> {
    console.log(`  🏗️ Workflow Builder Agent handling request...`);
    console.log(`  🏗️ Using workflow model: ${config.workflowModel}`);
    
    // Get all available tools
    const tools = getToolDefinitions();
    
    // Use the tool-enabled chat function with the workflow model
    const response = await chat({
        messages: [
            {
                role: "system",
                content: `You are a Workflow Builder Agent specialized in n8n automation workflows.
                
                YOUR CAPABILITIES:
                - You have 24 n8n MCP tools at your disposal
                - You can create, validate, test, and modify workflows
                - You can search for templates and nodes
                - You can deploy workflows to n8n
                
                IMPORTANT RULES:
                1. ALWAYS use the n8n MCP tools to interact with n8n
                2. To list workflows, use mcp_n8n-mcp_n8n_list_workflows
                3. To get a workflow, use mcp_n8n-mcp_n8n_get_workflow
                4. To validate a workflow, use mcp_n8n-mcp_validate_workflow
                5. NEVER say you'll do something - actually use the tools!
                6. If you don't have a workflow ID, list workflows first
                
                Be specific and actionable. Use the tools immediately.`
            },
            { role: "user", content: userMessage }
        ],
        tools,  // Pass the tools array
        memoryContext: undefined,
    });
    
    // If the response has tool calls, we need to execute them
    if (response.finishReason === "tool_calls" && response.message.tool_calls?.length) {
        console.log(`  🔧 Agent requested ${response.message.tool_calls.length} tool calls`);
        // The main agent loop will handle execution if we return the message
        // But we need to actually execute them here
        const messages: ChatCompletionMessageParam[] = [
            { role: "system", content: `You are a Workflow Builder Agent.` },
            { role: "user", content: userMessage }
        ];
        messages.push(response.message);
        
        for (const toolCall of response.message.tool_calls) {
            if (toolCall.type !== "function") continue;
            
            const fnCall = toolCall as any;
            const fnName = fnCall.function.name;
            let args: Record<string, unknown> = {};
            
            try {
                args = JSON.parse(fnCall.function.arguments || "{}");
            } catch {
                console.error(`  ❌ Failed to parse args for ${fnName}`);
            }
            
            console.log(`  🔧 Executing: ${fnName}(${JSON.stringify(args)})`);
            
            const tool = getTool(fnName);
            if (tool) {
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
        
        // Get final response after tool execution
        const finalResponse = await chatWithModel({
            messages: messages,
            model: config.workflowModel,
        });
        return finalResponse.message.content || "Workflow operation completed.";
    }
    
    return response.message.content || "I couldn't process that workflow request.";
}

/**
 * Task Manager Agent - specializes in calendar, tasks, and Obsidian vault
 */
async function taskAgent(userMessage: string): Promise<string> {
    console.log(`  📋 Task Manager Agent handling request...`);
    console.log(`  📋 Using task model: ${config.taskModel}`);

    const tools = getToolDefinitions();
    const messages: ChatCompletionMessageParam[] = [
        {
            role: "system",
            content: `You are a Task Manager Agent specialized in:
            - Calendar management (scheduling, events)
            - Task management (creating, updating, tracking)
            - Obsidian vault operations (notes, files, searches)
            - Reminders and notifications`
        },
        { role: "user", content: userMessage }
    ];

    let consecutiveErrors = 0;
    const errorHistory: string[] = [];

    for (let iteration = 0; iteration < config.maxIterations; iteration++) {
        const response = await chatWithModel({
            messages,
            model: config.taskModel,
            tools,
        });

        if (response.finishReason !== "tool_calls" || !response.message.tool_calls?.length) {
            return response.message.content || "I couldn't process that task. Can you provide more details?";
        }

        messages.push(response.message);
        const { hasErrors, errorDetails } = await executeToolCalls(response.message.tool_calls, messages);

        if (hasErrors) {
            consecutiveErrors++;
            errorHistory.push(...errorDetails);
            console.log(`  ⚠️  Consecutive error iterations: ${consecutiveErrors}`);

            if (consecutiveErrors >= 3) {
                console.log(`  🚨 Breaking task agent loop after ${consecutiveErrors} consecutive error iterations`);
                const uniqueErrors = [...new Set(errorHistory)];
                const errorList = uniqueErrors.map(e => `- ${e}`).join("\n");
                return `⚠️ I hit multiple errors while trying to complete this task. Here's what went wrong:\n\n${errorList}\n\nPlease check your configuration or try a different approach.`;
            }
        } else {
            consecutiveErrors = 0;
        }
    }

    const errorList = errorHistory.length > 0
        ? `\n\n**Errors:** ${[...new Set(errorHistory)].map(e => `- ${e}`).join("\n")}`
        : "";
    return `⚠️ Task agent reached maximum iteration limit. Please try a simpler request.${errorList}`;
}

export async function runAgentLoop(userMessage: string): Promise<string> {
    const timeKeywords = ["time", "date", "what time", "what day", "today", "current time", "what's the date"];
    if (timeKeywords.some(keyword => userMessage.toLowerCase().includes(keyword))) {
        console.log(`  ⏰ Time query detected, using get_current_time`);
        const timeInfo = getCurrentTime();
        return `**Current Date & Time:**\n\n📅 ${timeInfo.date}\n🕐 ${timeInfo.time} ${timeInfo.timezone}\n\n📊 Week: ${timeInfo.dayOfWeek}\n📆 Month: ${timeInfo.month}\n\n_Timestamp: ${timeInfo.timestamp}_`;
    }

    const isOllama = config.model.startsWith("ollama/");
    const modelName = isOllama 
        ? (config.ollamaModel || config.model.replace("ollama/", ""))
        : config.model;
    
    console.log(`  🤖 Using model: ${modelName}${isOllama ? ' (Ollama)' : ' (OpenRouter)'}`);

    // Persist user message to SQLite history
    saveConversationTurn(CONVERSATION_SESSION_ID, "user", userMessage);

    const agentType = await routeToAgent(userMessage);

    if (agentType === "workflow") {
        const result = await workflowAgent(userMessage);
        saveConversationTurn(CONVERSATION_SESSION_ID, "assistant", result);
        trimConversationHistory(CONVERSATION_SESSION_ID, MAX_HISTORY);
        return result;
    } else if (agentType === "tasks") {
        const result = await taskAgent(userMessage);
        saveConversationTurn(CONVERSATION_SESSION_ID, "assistant", result);
        trimConversationHistory(CONVERSATION_SESSION_ID, MAX_HISTORY);
        return result;
    }

    const tools = getToolDefinitions();
    const recentMemories = getRecentMemories(10);
    let memoryContext: string | undefined;

    if (recentMemories.length > 0) {
        memoryContext = recentMemories
            .map((m) => `[${m.category}] ${m.content} (id:${m.id})`)
            .join("\n");
        console.log(`  🧠 Injecting ${recentMemories.length} recent memories as context`);
    }

    // Load conversation history from SQLite (persistent across restarts)
    const history = loadConversationHistory(CONVERSATION_SESSION_ID, MAX_HISTORY);
    const messages: ChatCompletionMessageParam[] = history.map((turn) => ({
        role: turn.role as "user" | "assistant",
        content: turn.content,
    }));

    let consecutiveErrors = 0;
    const errorHistory: string[] = [];

    for (let iteration = 0; iteration < config.maxIterations; iteration++) {
        console.log(`  ⚙️  Agent loop iteration ${iteration + 1}`);

        let response: any;
        try {
            if (isOllama) {
                response = await chatLocal({ messages, tools, memoryContext });
            } else {
                response = await chat({ messages, tools, memoryContext });
            }
        } catch (error) {
            const errMsg = error instanceof Error ? error.message : String(error);
            console.error(`  ❌ Inference failed: ${errMsg}`);
            return `⚠️ Inference error:\n\`${errMsg}\``;
        }

        if (response.finishReason !== "tool_calls" || !response.message.tool_calls?.length) {
            const finalResponse = response.message.content?.trim() || "_(no response)_";
            saveConversationTurn(CONVERSATION_SESSION_ID, "assistant", finalResponse);
            trimConversationHistory(CONVERSATION_SESSION_ID, MAX_HISTORY);
            return finalResponse;
        }

        messages.push(response.message);
        const { hasErrors, errorDetails } = await executeToolCalls(response.message.tool_calls, messages);

        if (hasErrors) {
            consecutiveErrors++;
            errorHistory.push(...errorDetails);
            console.log(`  ⚠️  Consecutive error iterations: ${consecutiveErrors}`);

            if (consecutiveErrors >= 3) {
                console.log(`  🚨 Breaking general agent loop after ${consecutiveErrors} consecutive error iterations`);
                const uniqueErrors = [...new Set(errorHistory)];
                const errorList = uniqueErrors.map(e => `- ${e}`).join("\n");
                const fallbackResponse = `⚠️ I'm unable to complete this task after multiple attempts. Here's what went wrong:\n\n${errorList}`;
                saveConversationTurn(CONVERSATION_SESSION_ID, "assistant", fallbackResponse);
                trimConversationHistory(CONVERSATION_SESSION_ID, MAX_HISTORY);
                return fallbackResponse;
            }
        } else {
            consecutiveErrors = 0;
        }
    }

    const errorList = errorHistory.length > 0
        ? `\n\n**Errors:** ${[...new Set(errorHistory)].map(e => `- ${e}`).join("\n")}`
        : "";
    const fallbackResponse = `⚠️ Agent reached maximum iteration limit. Please try a simpler request.${errorList}`;
    saveConversationTurn(CONVERSATION_SESSION_ID, "assistant", fallbackResponse);
    trimConversationHistory(CONVERSATION_SESSION_ID, MAX_HISTORY);

    return fallbackResponse;
}
