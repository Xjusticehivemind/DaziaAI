import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export interface SSHOptions {
    host: string;
    user?: string;
    keyPath?: string;
    command: string;
}

export async function sshExecute(options: SSHOptions): Promise<string> {
    const user = options.user || process.env.THINKPAD_USER || "skynetmtrix";
    const keyPath = options.keyPath || process.env.SSH_KEY_PATH || "/home/skynetmtrix/DaziaAI/.ssh/dazia_key";
    const host = options.host;
    const command = options.command;
    
    try {
        const sshCommand = `ssh -i ${keyPath} -o StrictHostKeyChecking=no ${user}@${host} "${command}"`;
        console.log(`🔑 Executing SSH command on ${host}...`);
        const { stdout, stderr } = await execAsync(sshCommand);
        
        if (stderr && !stderr.includes("Warning")) {
            console.warn(`⚠️ SSH stderr: ${stderr}`);
        }
        
        return stdout || "Command executed successfully (no output)";
    } catch (error) {
        throw new Error(`SSH execution failed: ${error}`);
    }
}

export function registerSSHTool() {
    return {
        name: "ssh_execute",
        description: "Execute a command on a remote machine via SSH",
        parameters: {
            type: "object",
            properties: {
                host: {
                    type: "string",
                    description: "The hostname or IP address of the remote machine (e.g., thinkpad.local or 192.168.1.100)"
                },
                command: {
                    type: "string",
                    description: "The command to execute on the remote machine"
                }
            },
            required: ["host", "command"]
        },
        execute: async (args: { host: string; command: string }) => {
            return await sshExecute({
                host: args.host,
                command: args.command
            });
        }
    };
}
