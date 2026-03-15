import "dotenv/config";
import type { MCPServerConfig } from "./mcp.js";
interface Config {
    /** Telegram bot token from @BotFather */
    telegramBotToken: string;
    /** OpenRouter API key */
    openRouterApiKey: string;
    /** Allowed Telegram user IDs (whitelist) */
    allowedUserIds: number[];
    /** Model identifier (OpenRouter format) */
    model: string;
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
}
export declare const config: Config;
export {};
//# sourceMappingURL=config.d.ts.map