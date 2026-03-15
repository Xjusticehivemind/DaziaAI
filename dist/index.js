import { config } from "./config.js";
import { createBot } from "./bot.js";
import { initMCP, shutdownMCP } from "./mcp.js";
import { startHeartbeat, stopHeartbeat } from "./heartbeat.js";
// Force tool registration via loader (avoids circular imports)
import "./tools/loader.js";
console.log(`
╔══════════════════════════════════════════╗
║          🦀  GRAVITY CLAW  🦀           ║
║     Personal AI Agent — Level 5          ║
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
async function shutdown(signal) {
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
//# sourceMappingURL=index.js.map