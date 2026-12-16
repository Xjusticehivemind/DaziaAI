import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { registerTool } from "../tools/index.js";

export interface MCPServerConfig {
    /** Human-readable name for this server */
    name: string;
    /** Command to spawn the server (e.g. "npx", "node") */
    command: string;
    /** Arguments to the command */
    args?: string[];
    /** Extra environment variables for the child process */
    env?: Record<string, string>;
}

interface ConnectedServer {
    name: string;
    client: Client;
    transport: StdioClientTransport;
}

const connectedServers: ConnectedServer[] = [];

/**
 * Initialize MCP manager: spawn configured servers, discover their tools,
 * and register them in the Gravity Claw tool registry.
 */
export async function initMCP(configs: MCPServerConfig[]): Promise<void> {
    if (configs.length === 0) {
        console.log("  🔌 MCP: no servers configured");
        return;
    }

    console.log(`  🔌 MCP: connecting to ${configs.length} server(s)...`);

    for (const config of configs) {
        try {
            await connectServer(config);
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            console.error(`  ❌ MCP: failed to connect "${config.name}": ${msg}`);
        }
    }
}

async function connectServer(config: MCPServerConfig): Promise<void> {
    const transport = new StdioClientTransport({
        command: config.command,
        args: config.args ?? [],
        env: { ...process.env, ...(config.env ?? {}) } as Record<string, string>,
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
                    parameters: (mcpTool.inputSchema as Record<string, unknown>) ?? {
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
                                    return (block as { text: string }).text;
                                }
                                return JSON.stringify(block);
                            })
                            .join("\n");
                    }

                    return JSON.stringify(result);
                } catch (error) {
                    const msg = error instanceof Error ? error.message : String(error);
                    return JSON.stringify({ error: msg });
                }
            },
        });
    }

    connectedServers.push({ name: config.name, client, transport });
}

/** Cleanly shut down all MCP servers */
export async function shutdownMCP(): Promise<void> {
    for (const server of connectedServers) {
        try {
            await server.client.close();
            console.log(`  🔌 MCP "${server.name}": disconnected`);
        } catch {
            // ignore shutdown errors
        }
    }
    connectedServers.length = 0;
}
