import OpenAI from "openai";
import { config } from "./config.js";
import type {
    ChatCompletionMessageParam,
    ChatCompletionTool,
    ChatCompletionMessage,
} from "openai/resources/chat/completions.js";
import * as fs from "fs";
import * as path from "path";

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

const DEFAULT_SYSTEM_PROMPT = `You are Dazia, a Master Orchestrator AI running on Telegram. Your primary function is to analyze the user's input and determine the best course of action.`;

/** Dynamically load the system prompt from Master_System_Prompt.md in project root */
export function getSystemPrompt(): string {
    const promptPath = path.resolve(process.cwd(), "Master_System_Prompt.md");
    if (fs.existsSync(promptPath)) {
        return fs.readFileSync(promptPath, "utf-8");
    }
    return DEFAULT_SYSTEM_PROMPT;
}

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

    let systemContent = getSystemPrompt();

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
    let systemContent = getSystemPrompt();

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
        let systemContent = getSystemPrompt();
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

    let systemContent = getSystemPrompt();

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
