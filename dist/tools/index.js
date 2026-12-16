export * from "./get-current-time.js";
/** Registry of all available tools, keyed by tool name */
const registry = new Map();
export function registerTool(tool) {
    const name = tool.definition.function.name;
    if (registry.has(name)) {
        throw new Error(`Tool "${name}" is already registered`);
    }
    registry.set(name, tool);
    console.log(`  🔧 Registered tool: ${name}`);
}
export function getTool(name) {
    return registry.get(name);
}
export function getToolDefinitions() {
    return Array.from(registry.values()).map((t) => t.definition);
}
