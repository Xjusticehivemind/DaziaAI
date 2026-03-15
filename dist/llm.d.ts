import type { ChatCompletionMessageParam, ChatCompletionTool, ChatCompletionMessage } from "openai/resources/chat/completions.js";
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
export declare function chat(options: ChatOptions): Promise<ChatResponse>;
/** Chat via Ollama (local) — for simple tasks, free */
export declare function chatLocal(options: ChatOptions): Promise<ChatResponse>;
/** Check if Ollama is configured and available */
export declare function isOllamaAvailable(): boolean;
//# sourceMappingURL=llm.d.ts.map