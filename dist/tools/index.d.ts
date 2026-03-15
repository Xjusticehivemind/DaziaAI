import type { ChatCompletionFunctionTool } from "openai/resources/chat/completions/completions.js";
/** A tool that the agent can invoke. */
export interface ToolDefinition {
    /** OpenAI-format function tool schema */
    definition: ChatCompletionFunctionTool;
    /** Execute the tool with the given input, return a string result */
    execute: (input: Record<string, unknown>) => Promise<string>;
}
export declare function registerTool(tool: ToolDefinition): void;
export declare function getTool(name: string): ToolDefinition | undefined;
export declare function getToolDefinitions(): ChatCompletionFunctionTool[];
//# sourceMappingURL=index.d.ts.map