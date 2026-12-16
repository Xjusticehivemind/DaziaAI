import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";

const execAsync = promisify(exec);

interface RepoConfig {
    name: string;
    path: string;
    remote: string;
    branch: string;
}

const repos: RepoConfig[] = [
    { name: "DaziaAI", path: "/home/skynetmtrix/DaziaAI", remote: "origin", branch: "main" },
    // Add your other repos here
];

export async function checkRepoUpdates() {
    const results: string[] = [];
    
    for (const repo of repos) {
        console.log(`🔍 Checking ${repo.name}...`);
        
        try {
            // Fetch latest changes
            await execAsync(`git -C ${repo.path} fetch ${repo.remote}`);
            
            // Check if we're behind
            const { stdout } = await execAsync(`git -C ${repo.path} rev-list --count HEAD..${repo.remote}/${repo.branch}`);
            const commitsBehind = parseInt(stdout.trim());
            
            if (commitsBehind > 0) {
                results.push(`✅ ${repo.name}: ${commitsBehind} commits behind. Ready to update.`);
            } else {
                results.push(`✅ ${repo.name}: Already up to date.`);
            }
        } catch (error) {
            results.push(`❌ ${repo.name}: Error checking updates - ${error}`);
        }
    }
    
    return results;
}

export async function updateRepo(repoPath: string) {
    try {
        await execAsync(`git -C ${repoPath} pull`);
        return "✅ Update successful!";
    } catch (error) {
        return `❌ Update failed: ${error}`;
    }
}
