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
/**
 * Initialize MCP manager: spawn configured servers, discover their tools,
 * and register them in the Gravity Claw tool registry.
 */
export declare function initMCP(configs: MCPServerConfig[]): Promise<void>;
/** Cleanly shut down all MCP servers */
export declare function shutdownMCP(): Promise<void>;
//# sourceMappingURL=mcp.d.ts.map