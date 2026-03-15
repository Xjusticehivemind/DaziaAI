import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { registerTool } from "./tools/index.js";
const connectedServers = [];
/**
 * Initialize MCP manager: spawn configured servers, discover their tools,
 * and register them in the Gravity Claw tool registry.
 */
export async function initMCP(configs) {
    if (configs.length === 0) {
        console.log("  🔌 MCP: no servers configured");
        return;
    }
    console.log(`  🔌 MCP: connecting to ${configs.length} server(s)...`);
    for (const config of configs) {
        try {
            await connectServer(config);
        }
        catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            console.error(`  ❌ MCP: failed to connect "${config.name}": ${msg}`);
        }
    }
}
async function connectServer(config) {
    const transport = new StdioClientTransport({
        command: config.command,
        args: config.args ?? [],
        env: { ...process.env, ...(config.env ?? {}) },
    });
    const client = new Client({
        name: "gravity-claw",
        version: "1.0.0",
    });
    await client.connect(transport);
    // Discover tools exposed by this server
    const { tools } = await client.listTools();
    console.log(`  🔌 MCP "${config.name}": connected (${tools.length} tools)`);
    // Register each MCP tool in our registry with namespaced name
    for (const mcpTool of tools) {
        const toolName = `mcp_${config.name}_${mcpTool.name}`;
        registerTool({
            definition: {
                type: "function",
                function: {
                    name: toolName,
                    description: `[MCP: ${config.name}] ${mcpTool.description ?? mcpTool.name}`,
                    parameters: mcpTool.inputSchema ?? {
                        type: "object",
                        properties: {},
                    },
                },
            },
            execute: async (input) => {
                try {
                    const result = await client.callTool({
                        name: mcpTool.name,
                        arguments: input,
                    });
                    // MCP returns content blocks — concatenate text ones
                    if (Array.isArray(result.content)) {
                        return result.content
                            .map((block) => {
                            if (typeof block === "object" && block !== null && "text" in block) {
                                return block.text;
                            }
                            return JSON.stringify(block);
                        })
                            .join("\n");
                    }
                    return JSON.stringify(result);
                }
                catch (error) {
                    const msg = error instanceof Error ? error.message : String(error);
                    return JSON.stringify({ error: msg });
                }
            },
        });
    }
    connectedServers.push({ name: config.name, client, transport });
}
/** Cleanly shut down all MCP servers */
export async function shutdownMCP() {
    for (const server of connectedServers) {
        try {
            await server.client.close();
            console.log(`  🔌 MCP "${server.name}": disconnected`);
        }
        catch {
            // ignore shutdown errors
        }
    }
    connectedServers.length = 0;
}
//# sourceMappingURL=mcp.js.map