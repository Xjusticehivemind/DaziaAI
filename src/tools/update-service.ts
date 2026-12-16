import { registerTool } from "./index.js";
import { updateService } from "../skills/system/serviceMaintenance.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "update_service",
            description:
                "Update a system service (Docker, n8n, System, or Obsidian). For Docker-based services, this pulls the latest image and restarts the container.",
            parameters: {
                type: "object",
                properties: {
                    service_name: {
                        type: "string",
                        description: "The name of the service to update. Valid options: Docker, n8n, System, Obsidian.",
                    },
                },
                required: ["service_name"],
            },
        },
    },

    execute: async (input) => {
        try {
            const serviceName = input.service_name as string;
            const result = await updateService(serviceName);
            return result;
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
