import type { Bot } from "grammy";
/**
 * Start the heartbeat scheduler.
 * Sends proactive messages to the first whitelisted user.
 */
export declare function startHeartbeat(bot: Bot): void;
/** Stop all heartbeat cron jobs */
export declare function stopHeartbeat(): void;
//# sourceMappingURL=heartbeat.d.ts.map