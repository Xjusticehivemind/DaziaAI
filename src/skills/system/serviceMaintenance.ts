import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

interface Service {
    name: string;
    checkCmd: string;
    updateCmd: string;
}

const services: Service[] = [
    { name: "Docker", checkCmd: "docker --version", updateCmd: "sudo apt update && sudo apt upgrade docker-ce -y" },
    { name: "n8n", checkCmd: "docker ps | grep n8n", updateCmd: "docker pull n8nio/n8n && docker-compose down n8n && docker-compose up -d n8n" },
    { name: "System", checkCmd: "lsb_release -a", updateCmd: "sudo apt update && sudo apt upgrade -y" },
    { name: "Obsidian", checkCmd: "obsidian --version", updateCmd: "echo 'Obsidian updates via app store/website'" }
];

export async function checkServiceUpdates() {
    const results: string[] = [];
    
    for (const service of services) {
        try {
            const { stdout } = await execAsync(service.checkCmd);
            results.push(`✅ ${service.name}: Current version - ${stdout.trim().split("\n")[0]}`);
        } catch (error) {
            results.push(`❌ ${service.name}: Error checking - ${error}`);
        }
    }
    
    return results;
}

export async function updateService(serviceName: string) {
    const service = services.find(s => s.name.toLowerCase() === serviceName.toLowerCase());
    if (!service) {
        return `❌ Service "${serviceName}" not found`;
    }
    
    try {
        console.log(`🔄 Updating ${service.name}...`);
        await execAsync(service.updateCmd);
        return `✅ ${service.name} updated successfully!`;
    } catch (error) {
        return `❌ ${service.name} update failed: ${error}`;
    }
}
