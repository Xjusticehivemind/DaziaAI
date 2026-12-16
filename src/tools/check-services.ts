import { registerTool } from "./index.js";
import { checkServiceUpdates } from "../skills/system/serviceMaintenance.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "check_services",
            description:
                "Check the status and version of system services (Docker, n8n, System, Obsidian). Returns a list of currently installed/available services with their version info.",
            parameters: {
                type: "object",
                properties: {},
                required: [],
            },
        },
    },

    execute: async () => {
        try {
            const results = await checkServiceUpdates();
            return JSON.stringify({ results });
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
