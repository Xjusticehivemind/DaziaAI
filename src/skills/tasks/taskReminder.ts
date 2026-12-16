import * as fs from "fs";
import * as path from "path";
import { Bot } from "grammy";

interface Task {
    title: string;
    dueDate?: string;
    priority?: string;
    status: "pending" | "done" | "open" | "closed";
    filePath: string;
    fileName: string;
    lineNumber: number;
    source: "inline" | "frontmatter";
}

export async function scanTasks(): Promise<Task[]> {
    // Your actual tasks folder
    const taskPaths = [
        "/home/skynetmtrix/Obsidian Vault/TaskNotes/Tasks",
        "/home/skynetmtrix/Obsidian Vault/TaskNotes",
        "/home/skynetmtrix/Obsidian Vault"
    ];
    
    const tasks: Task[] = [];
    
    for (const vaultPath of taskPaths) {
        if (!fs.existsSync(vaultPath)) continue;
        
        console.log(`🔍 Scanning: ${vaultPath}`);
        const files = fs.readdirSync(vaultPath);
        
        for (const file of files) {
            if (!file.endsWith(".md")) continue;
            
            const fullPath = path.join(vaultPath, file);
            const content = fs.readFileSync(fullPath, "utf-8");
            const lines = content.split("\n");
            
            // Check if this file has frontmatter
            let frontmatter: any = {};
            let frontmatterEnd = -1;
            
            if (lines[0]?.trim() === "---") {
                // Parse frontmatter
                let frontmatterLines: string[] = [];
                for (let i = 1; i < lines.length; i++) {
                    if (lines[i].trim() === "---") {
                        frontmatterEnd = i;
                        break;
                    }
                    frontmatterLines.push(lines[i]);
                }
                
                // Parse YAML frontmatter
                for (const line of frontmatterLines) {
                    const match = line.match(/^(\w+):\s*(.+)$/);
                    if (match) {
                        const key = match[1].trim();
                        let value: any = match[2].trim();
                        // Try to parse dates
                        if (value.match(/^\d{4}-\d{2}-\d{2}/)) {
                            // Keep as string, it's a date
                        }
                        frontmatter[key] = value;
                    }
                }
                
                console.log(`  📄 ${file}: Found frontmatter with keys: ${Object.keys(frontmatter).join(", ")}`);
                
                // Check if this is a task file with frontmatter
                if (frontmatter.status || frontmatter.due || frontmatter.scheduled) {
                    // Extract title from filename or first content line
                    let title = file.replace(".md", "");
                    
                    // Try to get title from first non-empty line after frontmatter
                    let titleLine = "";
                    for (let i = frontmatterEnd + 1; i < lines.length; i++) {
                        if (lines[i].trim() && !lines[i].trim().startsWith("#")) {
                            titleLine = lines[i].trim();
                            break;
                        }
                    }
                    
                    if (titleLine) {
                        // Use the first line as title if it's not empty
                        title = titleLine.replace(/^#+\s*/, "").trim();
                    }
                    
                    // Determine status
                    let status: "pending" | "done" = "pending";
                    if (frontmatter.status === "closed" || frontmatter.status === "done" || frontmatter.status === "completed") {
                        status = "done";
                    }
                    
                    // Get due date
                    let dueDate: string | undefined = frontmatter.due || frontmatter.scheduled || frontmatter.date;
                    
                    // Get priority
                    let priority: string | undefined = frontmatter.priority;
                    if (priority === "normal") priority = "3";
                    if (priority === "high") priority = "4";
                    if (priority === "low") priority = "2";
                    
                    tasks.push({
                        title: title,
                        dueDate: dueDate,
                        priority: priority,
                        status: status,
                        filePath: fullPath,
                        fileName: file,
                        lineNumber: frontmatterEnd + 1,
                        source: "frontmatter"
                    });
                    
                    console.log(`    ✅ Task: "${title}" (${status})${dueDate ? ` due: ${dueDate}` : ""}`);
                    continue; // Skip inline scanning for this file
                }
            }
            
            // If no frontmatter, scan inline tasks
            console.log(`  📄 ${file}: Scanning for inline tasks`);
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                // Match: - [ ] Task title 📅 2024-12-25 ⭐3
                const match = line.match(/- \[([ x])\] (.+?)(?: 📅 (\d{4}-\d{2}-\d{2}))?(?: ⭐(\d+))?/);
                
                if (match) {
                    tasks.push({
                        title: match[2].trim(),
                        dueDate: match[3] || undefined,
                        priority: match[4] || undefined,
                        status: match[1] === "x" ? "done" : "pending",
                        filePath: fullPath,
                        fileName: file,
                        lineNumber: i + 1,
                        source: "inline"
                    });
                    console.log(`    ✅ Task: "${match[2].trim()}"`);
                }
            }
        }
    }
    
    console.log(`📊 Found ${tasks.length} tasks total`);
    return tasks;
}

export function getTasksDueToday(tasks: Task[]): Task[] {
    const today = new Date().toISOString().split("T")[0];
    return tasks.filter(t => t.dueDate === today && t.status !== "done" && t.status !== "closed");
}

export function getTasksDueTomorrow(tasks: Task[]): Task[] {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split("T")[0];
    return tasks.filter(t => t.dueDate === dateStr && t.status !== "done" && t.status !== "closed");
}

export function getOverdueTasks(tasks: Task[]): Task[] {
    const today = new Date().toISOString().split("T")[0];
    return tasks.filter(t => 
        t.dueDate && t.dueDate < today && t.status !== "done" && t.status !== "closed"
    );
}

export function getUpcomingTasks(tasks: Task[]): Task[] {
    const today = new Date();
    const weekFromNow = new Date();
    weekFromNow.setDate(weekFromNow.getDate() + 7);
    const todayStr = today.toISOString().split("T")[0];
    const weekStr = weekFromNow.toISOString().split("T")[0];
    
    return tasks.filter(t => 
        t.dueDate && t.dueDate > todayStr && t.dueDate <= weekStr && 
        t.status !== "done" && t.status !== "closed"
    );
}

export async function sendTaskReminders(bot: Bot, chatId: number) {
    console.log("📋 Scanning for tasks...");
    
    // ✅ FIRST: Get the tasks
    const tasks = await scanTasks();
    
    // ✅ THEN: Log the results
    console.log(`📊 Found ${tasks.length} tasks total`);
    const dates = tasks
        .filter(t => t.dueDate)
        .map(t => t.dueDate)
        .filter((v, i, a) => a.indexOf(v) === i)
        .sort();
    console.log(`📅 Due dates found: ${dates.join(', ') || 'None'}`);

    const today = new Date().toISOString().split("T")[0];
    console.log(`📅 Today's date: ${today}`);
    
    if (tasks.length === 0) {
        await bot.api.sendMessage(
            chatId, 
            "📋 **Task Reminders**\n\nNo tasks found in your Obsidian Vault.\n\n💡 *Task formats supported:*\n" +
            "**Frontmatter format:**\n```yaml\n---\nstatus: open\ndue: 2026-07-30\ntitle: Task name\n---\n```\n\n" +
            "**Inline format:**\n`- [ ] Task name 📅 2026-07-30`",
            { parse_mode: "Markdown" }
        );
        return;
    }
    
    const todayTasks = getTasksDueToday(tasks);
    const tomorrowTasks = getTasksDueTomorrow(tasks);
    const overdueTasks = getOverdueTasks(tasks);
    const upcomingTasks = getUpcomingTasks(tasks);
    
    let message = "📋 **Task Reminders**\n\n";
    let hasTasks = false;
    
    if (overdueTasks.length > 0) {
        hasTasks = true;
        message += "🔴 **OVERDUE TASKS**\n";
        for (const task of overdueTasks) {
            const priority = task.priority ? `⭐${task.priority} ` : "";
            message += `- ❌ ${priority}${task.title} (Due: ${task.dueDate})\n`;
            message += `  📄 ${task.fileName}\n`;
        }
        message += "\n";
    }
    
    if (todayTasks.length > 0) {
        hasTasks = true;
        message += "🔵 **Due Today**\n";
        for (const task of todayTasks) {
            const priority = task.priority ? `⭐${task.priority} ` : "";
            message += `- ${priority}${task.title}\n`;
            message += `  📄 ${task.fileName}\n`;
        }
        message += "\n";
    }
    
    if (tomorrowTasks.length > 0) {
        hasTasks = true;
        message += "🟡 **Due Tomorrow**\n";
        for (const task of tomorrowTasks) {
            message += `- ${task.title}\n`;
            message += `  📄 ${task.fileName}\n`;
        }
        message += "\n";
    }
    
    if (upcomingTasks.length > 0 && !hasTasks) {
        // If no immediate tasks, show what's coming up
        message += "📅 **Upcoming Tasks (Next 7 Days)**\n";
        for (const task of upcomingTasks.slice(0, 5)) {
            message += `- ${task.title} (Due: ${task.dueDate})\n`;
            message += `  📄 ${task.fileName}\n`;
        }
        if (upcomingTasks.length > 5) {
            message += `  ... and ${upcomingTasks.length - 5} more\n`;
        }
        message += "\n";
    }
    
    if (!hasTasks && upcomingTasks.length === 0) {
        message += "✅ No pending tasks due today or tomorrow! 🎉\n\n";
        const pendingTasks = tasks.filter(t => t.status !== "done" && t.status !== "closed");
        if (pendingTasks.length > 0) {
            message += `📊 You have ${pendingTasks.length} other pending tasks with no due date.`;
        }
    } else if (hasTasks) {
        const pendingTasks = tasks.filter(t => t.status !== "done" && t.status !== "closed");
        message += `\n📊 *Total pending tasks:* ${pendingTasks.length}`;
    }
    
    try {
        await bot.api.sendMessage(chatId, message, { parse_mode: "Markdown" });
        console.log("✅ Task reminders sent successfully");
    } catch (error) {
        console.error("❌ Failed to send task reminders:", error);
        await bot.api.sendMessage(chatId, "⚠️ Failed to send task reminders. Check the logs.");
    }
}
