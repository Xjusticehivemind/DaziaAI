import { registerTool } from "./index.js";
import { sshExecute } from "../skills/system/ssh.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "run_ssh",
            description:
                "Execute a command on a remote machine via SSH. Requires SSH key-based authentication to be configured (SSH_KEY_PATH env var).",
            parameters: {
                type: "object",
                properties: {
                    host: {
                        type: "string",
                        description: "The hostname or IP address of the remote machine (e.g. thinkpad.local or 192.168.1.100).",
                    },
                    command: {
                        type: "string",
                        description: "The shell command to execute on the remote machine.",
                    },
                },
                required: ["host", "command"],
            },
        },
    },

    execute: async (input) => {
        try {
            const result = await sshExecute({
                host: input.host as string,
                command: input.command as string,
            });
            return result;
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
