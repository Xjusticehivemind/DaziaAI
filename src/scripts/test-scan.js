const fs = require('fs');
const path = require('path');

function scanTasks() {
    const taskPaths = [
        "/home/skynetmtrix/Obsidian Vault/TaskNotes/Tasks",
        "/home/skynetmtrix/Obsidian Vault/TaskNotes",
        "/home/skynetmtrix/Obsidian Vault"
    ];
    
    const tasks = [];
    
    for (const vaultPath of taskPaths) {
        if (!fs.existsSync(vaultPath)) {
            console.log(`❌ Not found: ${vaultPath}`);
            continue;
        }
        
        console.log(`✅ Found: ${vaultPath}`);
        const files = fs.readdirSync(vaultPath);
        const mdFiles = files.filter(f => f.endsWith('.md'));
        
        console.log(`  📁 ${mdFiles.length} markdown files`);
        
        for (const file of mdFiles) {
            const fullPath = path.join(vaultPath, file);
            const content = fs.readFileSync(fullPath, 'utf-8');
            const lines = content.split('\n');
            let taskCount = 0;
            
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const match = line.match(/- \[([ x])\] (.+?)(?: 📅 (\d{4}-\d{2}-\d{2}))?/);
                if (match) {
                    taskCount++;
                    tasks.push({
                        title: match[2].trim(),
                        dueDate: match[3] || null,
                        status: match[1] === 'x' ? 'done' : 'pending',
                        file: file
                    });
                }
            }
            if (taskCount > 0) {
                console.log(`    📄 ${file}: ${taskCount} tasks`);
            }
        }
    }
    
    console.log(`\n📊 TOTAL: ${tasks.length} tasks found`);
    
    if (tasks.length > 0) {
        console.log('\n📋 Sample tasks:');
        tasks.slice(0, 5).forEach(t => {
            console.log(`  ${t.status === 'done' ? '✅' : '⬜'} ${t.title} (${t.file})`);
            if (t.dueDate) console.log(`    📅 Due: ${t.dueDate}`);
        });
    }
    
    return tasks;
}

scanTasks();
