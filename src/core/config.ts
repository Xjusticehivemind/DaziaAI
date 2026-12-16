import "dotenv/config";
import type { MCPServerConfig } from "./mcp.js";

interface Config {
    /** Telegram bot token from @BotFather */
    telegramBotToken: string;
    /** OpenRouter API key */
    openRouterApiKey: string;
    /** OpenRouter or custom gateway base URL (e.g. for OmniRoute) */
    openRouterBaseUrl: string;
    /** Allowed Telegram user IDs (whitelist) */
    allowedUserIds: number[];
    /** Model identifier for complex tasks (OpenRouter format) */
    model: string;
    /** Basic Model identifier for simple tasks (OpenRouter format) */
    basicModel: string | null;
    /** Max agentic loop iterations (safety limit) */
    maxIterations: number;
    /** OpenAI API key for Whisper transcription (optional) */
    openaiApiKey: string | null;
    /** ElevenLabs API key for TTS (optional) */
    elevenlabsApiKey: string | null;
    /** ElevenLabs voice ID */
    elevenlabsVoiceId: string;
    /** MCP server configurations */
    mcpServers: MCPServerConfig[];
    /** n8n API URL for workflow deployment (optional) */
    n8nApiUrl: string | null;
    /** n8n API key for workflow deployment (optional) */
    n8nApiKey: string | null;
    /** Ollama model for simple tasks (optional) */
    ollamaModel: string | null;
    /** Ollama base URL (optional) */
    ollamaBaseUrl: string;
    /** Heartbeat enabled toggle */
    heartbeatEnabled: boolean;
    /** Morning briefing cron schedule */
    heartbeatMorningCron: string | null;
    /** Periodic check-in cron schedule */
    heartbeatCheckinCron: string | null;
    /** Path to custom n8n workflow standards */
    n8nWorkflowStandardsPath: string | null;
    /** Path to example n8n workflows */
    n8nWorkflowsPath: string | null;
    /** Disable cloud models fallback entirely */
    disableCloud: boolean;
    /** Fallback model identifier for cloud emergencies */
    fallbackModel: string;
    /** Image generation model (OpenRouter image-capable model) */
    imageModel: string | null;
    /** Google OAuth 2.0 client ID (for Google Calendar, etc.) */
    googleClientId: string | null;
    /** Google OAuth 2.0 client secret */
    googleClientSecret: string | null;
    /** Google OAuth 2.0 redirect URI */
    googleRedirectUri: string;
    /** Agent System Models */
    masterModel: string;
    workflowModel: string;
    taskModel: string;
    /** Timezone */
    timezone: string;
}

function requireEnv(key: string): string {
    const value = process.env[key];
    if (!value) {
        throw new Error(`❌ Missing required environment variable: ${key}`);
    }
    return value;
}

function optionalEnv(key: string): string | null {
    return process.env[key] || null;
}

function parseUserIds(raw: string): number[] {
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

function parseMCPServers(raw: string | null): MCPServerConfig[] {
    if (!raw) return [];
    try {
        return JSON.parse(raw) as MCPServerConfig[];
    } catch {
        console.error("❌ Failed to parse MCP_SERVERS — must be valid JSON array");
        return [];
    }
}

const allowedUserIds = parseUserIds(requireEnv("ALLOWED_USER_IDS"));

if (allowedUserIds.length === 0) {
    throw new Error("❌ ALLOWED_USER_IDS must contain at least one user ID");
}

export const config: Config = {
    telegramBotToken: requireEnv("TELEGRAM_BOT_TOKEN"),
    openRouterApiKey: requireEnv("OPENROUTER_API_KEY"),
    openRouterBaseUrl: process.env["OPENROUTER_BASE_URL"] || "https://openrouter.ai/api/v1",
    allowedUserIds,
    model: process.env["MODEL"] ?? "google/gemini-2.5-flash",
    basicModel: optionalEnv("BASIC_MODEL"),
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
    disableCloud: (process.env["DISABLE_CLOUD"] ?? "false") === "true",
    fallbackModel: process.env["FALLBACK_MODEL"] ?? "meta-llama/llama-3.1-8b-instruct",
    imageModel: optionalEnv("IMAGE_MODEL") ?? null,
    googleClientId: optionalEnv("Client_ID") ?? optionalEnv("GOOGLE_CLIENT_ID") ?? null,
    googleClientSecret: optionalEnv("Client_Secret") ?? optionalEnv("GOOGLE_CLIENT_SECRET") ?? null,
    googleRedirectUri: process.env["GOOGLE_REDIRECT_URI"] ?? "urn:ietf:wg:oauth:2.0:oob",
    // Agent System Models
    masterModel: process.env["MASTER_MODEL"] || process.env["MODEL"] || "google/gemma-4-26b-a4b-it:free",
    workflowModel: process.env["WORKFLOW_MODEL"] || process.env["MODEL"] || "nvidia/nemotron-3-ultra-550b-a55b:free",
    taskModel: process.env["TASK_MODEL"] || process.env["MODEL"] || "nvidia/nemotron-3-nano-30b-a3b:free",
    // Timezone
    timezone: process.env["TIMEZONE"] || process.env["TZ"] || "America/Los_Angeles",
};
