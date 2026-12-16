import { registerTool } from "./index.js";
import { config } from "../core/config.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "deploy_n8n_workflow",
            description:
                "Deploy an n8n workflow to the live n8n instance. Takes complete n8n workflow JSON and creates it via the n8n REST API. Returns the created workflow URL. Requires N8N_API_URL and N8N_API_KEY to be configured.",
            parameters: {
                type: "object",
                properties: {
                    name: {
                        type: "string",
                        description: "Name for the workflow.",
                    },
                    workflow_json: {
                        type: "string",
                        description:
                            "Complete n8n workflow JSON string. Must include 'nodes' and 'connections' arrays.",
                    },
                    activate: {
                        type: "boolean",
                        description:
                            "Whether to activate the workflow after creation. Defaults to false.",
                    },
                },
                required: ["name", "workflow_json"],
            },
        },
    },

    execute: async (input) => {
        const { n8nApiUrl, n8nApiKey } = config;

        if (!n8nApiUrl || !n8nApiKey) {
            return JSON.stringify({
                error: "n8n API not configured. Set N8N_API_URL and N8N_API_KEY in .env",
                hint: "Generate an API key at your n8n instance: Settings → API → Create API Key",
            });
        }

        const workflowName = input.name as string;
        const activate = (input.activate as boolean) ?? false;

        // Parse and validate the workflow JSON
        let workflowData: Record<string, unknown>;
        try {
            workflowData = JSON.parse(input.workflow_json as string);
        } catch (error) {
            return JSON.stringify({
                error: "Invalid JSON",
                details: error instanceof Error ? error.message : String(error),
            });
        }

        // Ensure required fields
        if (!workflowData.nodes || !Array.isArray(workflowData.nodes)) {
            return JSON.stringify({
                error: "Workflow JSON must contain a 'nodes' array",
            });
        }

        // Build the workflow payload
        const payload = {
            name: workflowName,
            nodes: workflowData.nodes,
            connections: workflowData.connections ?? {},
            settings: workflowData.settings ?? {
                executionOrder: "v1",
            },
            staticData: workflowData.staticData ?? null,
        };

        try {
            // Create the workflow
            const createResponse = await fetch(`${n8nApiUrl}/workflows`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-N8N-API-KEY": n8nApiKey,
                },
                body: JSON.stringify(payload),
            });

            if (!createResponse.ok) {
                const errorText = await createResponse.text();
                return JSON.stringify({
                    error: `n8n API error (${createResponse.status})`,
                    details: errorText.slice(0, 1000),
                });
            }

            const created = (await createResponse.json()) as Record<string, unknown>;
            const workflowId = created.id;

            // Optionally activate
            if (activate && workflowId) {
                try {
                    await fetch(`${n8nApiUrl}/workflows/${workflowId}/activate`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "X-N8N-API-KEY": n8nApiKey,
                        },
                    });
                } catch {
                    // Non-fatal: workflow was created but activation failed
                    return JSON.stringify({
                        status: "created_but_not_activated",
                        workflowId,
                        name: workflowName,
                        warning: "Workflow created but activation failed. Activate manually in the n8n UI.",
                        url: `${n8nApiUrl.replace("/api/v1", "")}/workflow/${workflowId}`,
                    });
                }
            }

            return JSON.stringify({
                status: activate ? "created_and_activated" : "created",
                workflowId,
                name: workflowName,
                url: `${n8nApiUrl.replace("/api/v1", "")}/workflow/${workflowId}`,
            });
        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            return JSON.stringify({ error: msg });
        }
    },
});
