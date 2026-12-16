import type { ChatCompletionTool } from "openai/resources/chat/completions/completions.js";
export * from "./get-current-time.js";

/** A tool that the agent can invoke. */
export interface ToolDefinition {
    /** OpenAI-format function tool schema */
    definition: ChatCompletionTool;
    /** Execute the tool with the given input, return a string result */
    execute: (input: Record<string, unknown>) => Promise<string>;
}

/** Registry of all available tools, keyed by tool name */
const registry = new Map<string, ToolDefinition>();

export function registerTool(tool: ToolDefinition): void {
    const name = (tool.definition as any).function.name;
    if (registry.has(name)) {
        throw new Error(`Tool "${name}" is already registered`);
    }
    registry.set(name, tool);
    console.log(`  🔧 Registered tool: ${name}`);
}

export function getTool(name: string): ToolDefinition | undefined {
    return registry.get(name);
}

export function getToolDefinitions(): ChatCompletionTool[] {
    return Array.from(registry.values()).map((t) => t.definition);
}
