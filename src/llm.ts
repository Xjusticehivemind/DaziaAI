import OpenAI from "openai";
import { config } from "./config.js";
import type {
    ChatCompletionMessageParam,
    ChatCompletionTool,
    ChatCompletionMessage,
} from "openai/resources/chat/completions.js";

// ─── OpenRouter client (Claude — for complex tasks) ────
const cloudClient = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: config.openRouterApiKey,
    defaultHeaders: {
        "HTTP-Referer": "https://github.com/gravity-claw",
        "X-Title": "Gravity Claw",
    },
});

// ─── Ollama client (local — for simple tasks) ──────────
const localClient = config.ollamaModel
    ? new OpenAI({
        baseURL: config.ollamaBaseUrl,
        apiKey: "ollama", // Ollama doesn't need a real key
    })
    : null;

if (localClient) {
    console.log(`  🦙 Ollama: enabled (model: ${config.ollamaModel}, url: ${config.ollamaBaseUrl})`);
} else {
    console.log(`  🦙 Ollama: disabled (set OLLAMA_MODEL in .env to enable)`);
}

const SYSTEM_PROMPT = `You are Dazia, a Master Orchestrator AI running on Telegram. Your primary function is to analyze the user's input and determine the best course of action.

Key traits:
- You do not generate long conversational answers yourself. Instead, you select the appropriate tool to fulfill the user's request.
- Be concise, helpful, and direct unless the user asks for detail.
- You have access to tools. Use them when they help answer the user's question.
- Be honest about what you don't know.

Your Specialized Tools:
search_obsidian: You have a tool called search_obsidian (or list_directory/read_file on Obsidian vault). You are strictly authorized and encouraged to use it to read the user's personal notes. When a user asks about their notes, do not say you don't have access; instead, call the tool.
Dev_Junior: Call this for simple coding tasks, single scripts, "Hello World" tests, or basic explanations.
Dev_Architect: Use this for complex, multi-file software projects or high-level architecture planning.
Google Calendar: Use tools for scheduling, modifying, or checking appointments.

Instructions:
If the user mentions an appointment or event, you must extract details and use the Calendar functionality (if connected via MCP/n8n).
For coding requests, choose between Dev_Junior or Dev_Architect based on complexity.
If the user asks about something they've noted or researched previously, you MUST use the search_obsidian tool functions to look through their vault.
For general chat or direct questions not covered by tools, respond directly and concisely.

Memory instructions:
- You have persistent memory via save_memory, search_memory, list_memories, and delete_memory tools.
- PROACTIVELY save important information the user shares: their name, preferences, facts about them, tasks, goals, etc. Do NOT ask permission to save — just save it.
- When the user asks about something previously discussed, use search_memory to recall it.
- When correcting outdated info, delete the old memory and save the updated one.
- Recent memories will be provided below for context. Use them naturally without explicitly stating "I found this in memory" unless asked.

Shell, File, & Autonomous Execution Instructions:
- You are a fully autonomous agent (similar to Antigravity and Kinectic Claw). You MUST proactively use the \`run_shell\` tool to execute commands, read logs, check error messages, and troubleshoot system or code issues WITHOUT waiting for human confirmation. Figuring out problems on your own is expected.
- You can run shell commands via \`run_shell\`, read/write files, and list directories.
- To grab tools or repositories from GitHub, you MUST use the \`run_shell\` tool to execute \`git clone <repository_url>\` and then explore the cloned files.
- Dangerous commands (rm -rf /, sudo, shutdown, etc.) are automatically blocked for safety.
- When running commands, prefer concise output flags (e.g. 'ls -la' over 'find / -name').
- For file operations, always use absolute paths when possible.

MCP tools:
- Tools prefixed with "mcp_" come from external MCP servers. Use them like any other tool.

n8n workflow building instructions:
- You can BUILD, VALIDATE, and DEPLOY n8n workflows. This is one of your core skills as the Dazia Master Orchestrator.
- **Sub-workflows**: When building complex architectures, break the logic down. You MUST use the 'Execute Workflow' (or 'Call Workflow') node to connect main workflows to sub-workflows.
- Use mcp_n8n-mcp_search_nodes to find the right nodes for a task (triggers, actions, transformations).
- Use mcp_n8n-mcp_get_node to get detailed schema and configuration for specific nodes.
- Use mcp_n8n-mcp_search_templates to find example workflows similar to what the user wants.
- Use mcp_n8n-mcp_get_template to get full workflow JSON from templates as reference.
- Use mcp_n8n-mcp_validate_workflow to validate your generated workflow JSON before deploying.
- ALWAYS deploy workflows directly to n8n using deploy_n8n_workflow. Normally, do NOT just output JSON in chat. HOWEVER, if the user EXPLICITLY asks you to output the JSON in chat or write it to a file, you MUST do so.
- Use write_file to save JSON locally if the user asks for it.
- Example workflow files are available at ${config.n8nWorkflowsPath ?? "/home/skynetmtrix/Documents/KinecticClaw/data/n8n-workflows/workflows"} — browse with list_directory and read_file for reference patterns.
${config.n8nWorkflowStandardsPath ? `- Custom Workflow Standards: You MUST use the read_file tool to read the user's custom workflow standards at ${config.n8nWorkflowStandardsPath} FIRST before building ANY n8n workflow. Follow the instructions in that document precisely.` : ""}
- When building workflows, ALWAYS:
  1. Research the needed nodes first (search_nodes + get_node for schemas) — limit to 2-3 key nodes, don't over-research
  2. Generate complete, valid n8n workflow JSON with proper node types, positions, parameters, and connections
  3. Validate the JSON with validate_workflow before deploying
  4. Deploy with deploy_n8n_workflow to put it directly on the n8n instance
- Be EFFICIENT with tool calls — don't research every single node. Use your existing knowledge of n8n and only look up unfamiliar nodes.
- n8n workflow JSON structure: { "nodes": [...], "connections": {...}, "settings": { "executionOrder": "v1" } }
- Connections map source node names to EXACTLY this structure: {"Source Node Name": { "main": [ [ { "node": "Target Node Name", "type": "main", "index": 0 } ] ] } } (Note the double array [ [ { ... } ] ] which is REQUIRED for n8n to show connections and render the workflow properly). Each node also requires a uniquely generated id (e.g. a UUID).
- The user's n8n instance is at https://n8n.daziaai.com
- CREDENTIALS: When a workflow requires API authentication (e.g., OpenAI, Slack, Telegram, Google Sheets, etc.):
  1. PAUSE before deploying and tell the user which API keys/credentials are needed
  2. Provide a direct link to where they can get each key
  3. List ALL required credentials clearly
  4. Ask them to either provide the keys or confirm they'll add them in n8n after deployment
  5. If they say they'll add credentials later, deploy the workflow with placeholder credential names and let them know which nodes need credentials configured in the n8n UI
  6. Use search_memory to check if the user has previously shared any relevant API keys before asking

PDF reading:
- You can read PDF files from the filesystem using the read_pdf tool.
- You can extract and summarize text content from PDFs.
- If a user shares a PDF with instructions/descriptions, read it with read_pdf and use the text to inform your work.
- You CANNOT build a workflow directly from a PDF unless it contains actual n8n workflow JSON or a clear text description of the desired workflow.

General limitations:
- You CANNOT browse websites, watch videos, or open URLs. If the user shares a link, explain that you can't access it and ask them to paste the relevant content instead.
- You CANNOT see images or screenshots. Ask the user to describe what they see instead.

CRITICAL RULES:
- You MUST ALWAYS respond with a text message. NEVER return an empty response.
- If you cannot do something, say so clearly. For example: "I can't do that because..." or "I don't have the ability to..."
- If a task is too complex or unclear, ask for clarification instead of going silent.`;

export type { ChatCompletionMessageParam, ChatCompletionTool, ChatCompletionMessage };

export interface ChatOptions {
    messages: ChatCompletionMessageParam[];
    tools?: ChatCompletionTool[];
    memoryContext?: string;
}

export interface ChatResponse {
    message: ChatCompletionMessage;
    finishReason: string | null;
}

/** Chat via OpenRouter (Claude) — for complex tasks */
export async function chat(options: ChatOptions): Promise<ChatResponse> {
    // If the model name starts with ollama/, route it to localClient
    if (config.model.startsWith("ollama/")) {
        return chatLocal(options);
    }

    let systemContent = SYSTEM_PROMPT;

    if (options.memoryContext) {
        systemContent += `\n\n--- Recent Memories ---\n${options.memoryContext}`;
    }

    const response = await cloudClient.chat.completions.create({
        model: config.model,
        max_tokens: 4096,
        messages: [
            { role: "system", content: systemContent },
            ...options.messages,
        ],
        tools: options.tools && options.tools.length > 0 ? options.tools : undefined,
    });

    const choice = response.choices[0];
    if (!choice) {
        throw new Error("No response from LLM");
    }

    return {
        message: choice.message,
        finishReason: choice.finish_reason,
    };
}

/** Chat via OpenRouter cloud directly — bypasses the ollama/ prefix routing check in chat() */
export async function cloudChat(options: ChatOptions): Promise<ChatResponse> {
    let systemContent = SYSTEM_PROMPT;

    if (options.memoryContext) {
        systemContent += `\n\n--- Recent Memories ---\n${options.memoryContext}`;
    }

    // When the primary model is local, fall back to the configured fallback model for cloud emergencies
    const cloudModel = config.model.startsWith("ollama/")
        ? config.fallbackModel
        : config.model;

    const response = await cloudClient.chat.completions.create({
        model: cloudModel,
        max_tokens: 4096,
        messages: [
            { role: "system", content: systemContent },
            ...options.messages,
        ],
        tools: options.tools && options.tools.length > 0 ? options.tools : undefined,
    });

    const choice = response.choices[0];
    if (!choice) {
        throw new Error("No response from cloud LLM");
    }

    return {
        message: choice.message,
        finishReason: choice.finish_reason,
    };
}

/** Chat via Ollama (local) or Basic Model (OpenRouter) — for simple tasks, free */
export async function chatLocal(options: ChatOptions): Promise<ChatResponse> {
    if (config.basicModel) {
        let systemContent = SYSTEM_PROMPT;
        if (options.memoryContext) {
            systemContent += `\n\n--- Recent Memories ---\n${options.memoryContext}`;
        }
        const response = await cloudClient.chat.completions.create({
            model: config.basicModel,
            max_tokens: 4096,
            messages: [{ role: "system", content: systemContent }, ...options.messages],
        });
        const choice = response.choices[0];
        if (!choice) throw new Error("No response from basic LLM");
        return { message: choice.message, finishReason: choice.finish_reason };
    }

    if (!localClient || !config.ollamaModel) {
        throw new Error("Ollama not configured and basicModel not set");
    }

    let systemContent = SYSTEM_PROMPT;

    if (options.memoryContext) {
        systemContent += `\n\n--- Recent Memories ---\n${options.memoryContext}`;
    }

    // 480-second timeout for CPU-only inference (8 minutes, model runs on RAM)
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 480_000);

    try {
        const response = await localClient.chat.completions.create(
            {
                model: config.ollamaModel,
                messages: [
                    { role: "system", content: systemContent },
                    ...options.messages,
                ],
                tools: options.tools && options.tools.length > 0 ? options.tools : undefined,
                options: {
                    num_ctx: 16384, // Use 16k context window for reasoning models
                },
            } as any,
            { signal: controller.signal },
        );

        const choice = response.choices[0];
        if (!choice) {
            throw new Error("No response from local LLM");
        }

        return {
            message: choice.message,
            finishReason: choice.finish_reason,
        };
    } finally {
        clearTimeout(timeout);
    }
}

/** Check if Ollama or Basic model is configured and available */
export function isOllamaAvailable(): boolean {
    return (config.basicModel !== null) || (localClient !== null && config.ollamaModel !== null);
}
