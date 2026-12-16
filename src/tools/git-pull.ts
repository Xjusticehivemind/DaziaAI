import { registerTool } from "./index.js";
import { updateRepo } from "../skills/automation/githubUpdater.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "git_pull",
            description:
                "Pull the latest changes from the remote for a tracked git repository. Uses the repo path configured in githubUpdater.ts.",
            parameters: {
                type: "object",
                properties: {
                    repo_path: {
                        type: "string",
                        description: "The filesystem path to the git repository to update (e.g. /home/skynetmtrix/DaziaAI).",
                    },
                },
                required: ["repo_path"],
            },
        },
    },

    execute: async (input) => {
        try {
            const repoPath = input.repo_path as string;
            const result = await updateRepo(repoPath);
            return result;
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
