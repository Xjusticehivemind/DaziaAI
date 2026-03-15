import "dotenv/config";
function requireEnv(key) {
    const value = process.env[key];
    if (!value) {
        throw new Error(`❌ Missing required environment variable: ${key}`);
    }
    return value;
}
function optionalEnv(key) {
    return process.env[key] || null;
}
function parseUserIds(raw) {
    return raw
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0)
        .map((id) => {
        const num = Number(id);
        if (!Number.isInteger(num)) {
            throw new Error(`❌ Invalid user ID (not an integer): "${id}"`);
        }
        return num;
    });
}
const allowedUserIds = parseUserIds(requireEnv("ALLOWED_USER_IDS"));
if (allowedUserIds.length === 0) {
    throw new Error("❌ ALLOWED_USER_IDS must contain at least one user ID");
}
export const config = {
    telegramBotToken: requireEnv("TELEGRAM_BOT_TOKEN"),
    openRouterApiKey: requireEnv("OPENROUTER_API_KEY"),
    allowedUserIds,
    model: process.env["MODEL"] ?? "anthropic/claude-sonnet-4",
    maxIterations: 25,
    openaiApiKey: optionalEnv("OPENAI_API_KEY"),
    elevenlabsApiKey: optionalEnv("ELEVENLABS_API_KEY"),
    elevenlabsVoiceId: process.env["ELEVENLABS_VOICE_ID"] ?? "JBFqnCBsd6RMkjVDRZzb",
    mcpServers: parseMCPServers(optionalEnv("MCP_SERVERS")),
    n8nApiUrl: optionalEnv("N8N_API_URL"),
    n8nApiKey: optionalEnv("N8N_API_KEY"),
    ollamaModel: optionalEnv("OLLAMA_MODEL"),
    ollamaBaseUrl: process.env["OLLAMA_BASE_URL"] ?? "http://localhost:11434/v1",
    heartbeatEnabled: (process.env["HEARTBEAT_ENABLED"] ?? "true") === "true",
    heartbeatMorningCron: optionalEnv("HEARTBEAT_MORNING_CRON") ?? "0 8 * * *",
    heartbeatCheckinCron: optionalEnv("HEARTBEAT_CHECKIN_CRON"),
    n8nWorkflowStandardsPath: optionalEnv("N8N_WORKFLOW_STANDARDS_PATH"),
    n8nWorkflowsPath: optionalEnv("N8N_WORKFLOWS_PATH"),
};
function parseMCPServers(raw) {
    if (!raw)
        return [];
    try {
        return JSON.parse(raw);
    }
    catch {
        console.error("❌ Failed to parse MCP_SERVERS — must be valid JSON array");
        return [];
    }
}
//# sourceMappingURL=config.js.map