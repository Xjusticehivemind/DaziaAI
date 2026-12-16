import { registerTool } from "./index.js";
import { checkRepoUpdates } from "../skills/automation/githubUpdater.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "check_git_status",
            description:
                "Check if tracked git repositories have updates available from their remotes. Returns a list of repos and whether they are behind.",
            parameters: {
                type: "object",
                properties: {},
                required: [],
            },
        },
    },

    execute: async () => {
        try {
            const results = await checkRepoUpdates();
            return JSON.stringify({ results });
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
