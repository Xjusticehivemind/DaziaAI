import { registerTool } from "./index.js";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

/** Patterns that are blocked for safety */
const BLOCKED_PATTERNS = [
    /rm\s+(-[a-zA-Z]*f[a-zA-Z]*\s+)?\/(?!\w)/i,  // rm -rf / or rm /
    /sudo\s/i,
    /mkfs/i,
    /dd\s+if=/i,
    /:\(\)\s*\{/,                                    // fork bomb
    />\s*\/dev\/sd/i,
    /shutdown/i,
    /reboot/i,
    /init\s+0/i,
    /halt\b/i,
    /chmod\s+777\s+\//i,
    /chown\s+-R\s+.*\s+\//i,
];

function isDangerous(command: string): boolean {
    return BLOCKED_PATTERNS.some((pattern) => pattern.test(command));
}

const MAX_OUTPUT = 4000;
const TIMEOUT_MS = 30_000;

registerTool({
    definition: {
        type: "function",
        function: {
            name: "run_shell",
            description:
                "Execute a shell command and return its output. Dangerous commands (rm -rf /, sudo, shutdown, etc.) are blocked. Output is truncated to 4000 chars. Timeout: 30 seconds.",
            parameters: {
                type: "object",
                properties: {
                    command: {
                        type: "string",
                        description: "The shell command to execute.",
                    },
                    cwd: {
                        type: "string",
                        description: "Working directory. Defaults to the project root.",
                    },
                },
                required: ["command"],
            },
        },
    },

    execute: async (input) => {
        const command = input.command as string;
        const cwd = (input.cwd as string) || process.cwd();

        // Safety check
        if (isDangerous(command)) {
            return JSON.stringify({
                error: "🚫 Command blocked for safety",
                command,
                hint: "This command matches a dangerous pattern and was not executed.",
            });
        }

        try {
            const { stdout, stderr } = await execAsync(command, {
                cwd,
                timeout: TIMEOUT_MS,
                maxBuffer: 1024 * 1024, // 1MB
                env: { ...process.env, TERM: "dumb" },
            });

            const truncatedStdout = stdout.length > MAX_OUTPUT
                ? stdout.slice(0, MAX_OUTPUT) + "\n... (truncated)"
                : stdout;

            const truncatedStderr = stderr.length > MAX_OUTPUT
                ? stderr.slice(0, MAX_OUTPUT) + "\n... (truncated)"
                : stderr;

            return JSON.stringify({
                stdout: truncatedStdout || "(no output)",
                stderr: truncatedStderr || "",
                exitCode: 0,
            });
        } catch (error: unknown) {
            const err = error as { stdout?: string; stderr?: string; code?: number; killed?: boolean; message?: string };

            if (err.killed) {
                return JSON.stringify({
                    error: `Command timed out after ${TIMEOUT_MS / 1000}s and was killed`,
                    command,
                });
            }

            return JSON.stringify({
                stdout: (err.stdout || "").slice(0, MAX_OUTPUT),
                stderr: (err.stderr || err.message || "Unknown error").slice(0, MAX_OUTPUT),
                exitCode: err.code ?? 1,
            });
        }
    },
});
