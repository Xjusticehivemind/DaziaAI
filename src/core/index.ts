// Force unbuffered stdout for real-time Docker logs
const stdoutHandle = (process.stdout as any)._handle;
if (stdoutHandle?.setBlocking) {
    stdoutHandle.setBlocking(true);
}
const stderrHandle = (process.stderr as any)._handle;
if (stderrHandle?.setBlocking) {
    stderrHandle.setBlocking(true);
}

import { config } from "./config.js";
import "../tools/loader.js"; 
import { createBot } from "./bot.js";
import { initMCP, shutdownMCP } from "./mcp.js";
import { startHeartbeat, stopHeartbeat } from "../skills/tasks/heartbeat.js";

// Force tool registration via loader (avoids circular imports)
import "../tools/loader.js";

console.log(`
╔══════════════════════════════════════════╗
║             🦋  DAZIA AI  🦋            ║
║     Master Orchestrator — Level 5        ║
╚══════════════════════════════════════════╝
`);

console.log(`📋 Config:`);
console.log(`  Model:    ${config.model}`);
console.log(`  Users:    ${config.allowedUserIds.join(", ")}`);
console.log(`  Max iter: ${config.maxIterations}`);
console.log();

const bot = createBot();

// ─── Initialize MCP servers ─────────────────────────────
await initMCP(config.mcpServers);

// ─── Start heartbeat scheduler ──────────────────────────
startHeartbeat(bot);

// ─── Graceful shutdown ──────────────────────────────────
async function shutdown(signal: string) {
    console.log(`\n🛑 Received ${signal} — shutting down gracefully...`);
    bot.stop();
    stopHeartbeat();
    await shutdownMCP();
    process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

// ─── Start long-polling (no web server!) ────────────────
console.log("\n🚀 Starting Telegram long-polling...\n");
bot.start({
    onStart: (botInfo) => {
        console.log(`✅ Bot is live! @${botInfo.username}`);
        console.log(`   Send a message on Telegram to get started.\n`);
    },
});
