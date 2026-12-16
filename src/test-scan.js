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
        
        console.log(`\n✅ Found: ${vaultPath}`);
        const files = fs.readdirSync(vaultPath);
        const mdFiles = files.filter(f => f.endsWith('.md'));
        
        console.log(`  📁 ${mdFiles.length} markdown files`);
        
        for (const file of mdFiles) {
            const fullPath = path.join(vaultPath, file);
            const content = fs.readFileSync(fullPath, 'utf-8');
            const lines = content.split('\n');
            let taskCount = 0;
            
            console.log(`\n  📄 Checking: ${file}`);
            
            // Check for frontmatter
            let frontmatter = {};
            let frontmatterEnd = -1;
            
            if (lines[0]?.trim() === "---") {
                console.log(`    🔍 Found frontmatter in ${file}`);
                let frontmatterLines = [];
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
                        frontmatter[match[1].trim()] = match[2].trim();
                    }
                }
                
                console.log(`    📋 Frontmatter keys: ${Object.keys(frontmatter).join(", ")}`);
                
                // Check if this is a task
                if (frontmatter.status || frontmatter.due || frontmatter.scheduled) {
                    // Extract title
                    let title = file.replace(".md", "");
                    
                    // Try to get title from first line after frontmatter
                    let titleLine = "";
                    for (let i = frontmatterEnd + 1; i < lines.length; i++) {
                        if (lines[i].trim() && !lines[i].trim().startsWith("#")) {
                            titleLine = lines[i].trim();
                            break;
                        }
                    }
                    
                    if (titleLine) {
                        title = titleLine.replace(/^#+\s*/, "").trim();
                    }
                    
                    const status = frontmatter.status || "open";
                    const dueDate = frontmatter.due || frontmatter.scheduled || frontmatter.date;
                    
                    console.log(`    ✅ TASK FOUND: "${title}"`);
                    console.log(`       Status: ${status}`);
                    if (dueDate) console.log(`       Due: ${dueDate}`);
                    
                    tasks.push({
                        title: title,
                        dueDate: dueDate || null,
                        status: status === 'closed' || status === 'done' || status === 'completed' ? 'done' : 'pending',
                        file: file,
                        source: 'frontmatter'
                    });
                    taskCount++;
                    continue; // Skip inline scanning for this file
                }
            }
            
            // If no frontmatter, scan for inline tasks
            if (taskCount === 0) {
                for (let i = 0; i < lines.length; i++) {
                    const line = lines[i];
                    const match = line.match(/- \[([ x])\] (.+?)(?: 📅 (\d{4}-\d{2}-\d{2}))?(?: ⭐(\d+))?/);
                    if (match) {
                        taskCount++;
                        tasks.push({
                            title: match[2].trim(),
                            dueDate: match[3] || null,
                            status: match[1] === 'x' ? 'done' : 'pending',
                            file: file,
                            source: 'inline'
                        });
                        console.log(`    ✅ TASK FOUND: "${match[2].trim()}"`);
                    }
                }
            }
            
            if (taskCount === 0) {
                console.log(`    ⚠️ No tasks found in ${file}`);
            } else {
                console.log(`    📊 Found ${taskCount} task(s) in ${file}`);
            }
        }
    }
    
    console.log(`\n${'='.repeat(50)}`);
    console.log(`📊 TOTAL: ${tasks.length} tasks found`);
    console.log(`${'='.repeat(50)}`);
    
    if (tasks.length > 0) {
        console.log('\n📋 All tasks:');
        tasks.forEach((t, index) => {
            const statusIcon = t.status === 'done' ? '✅' : '⬜';
            console.log(`  ${index + 1}. ${statusIcon} ${t.title}`);
            console.log(`     📄 ${t.file}`);
            if (t.dueDate) console.log(`     📅 Due: ${t.dueDate}`);
            console.log(`     📍 Source: ${t.source}`);
        });
    } else {
        console.log('\n❌ No tasks found. Check that your tasks use one of these formats:');
        console.log('   Frontmatter:');
        console.log('   ---');
        console.log('   status: open');
        console.log('   due: 2026-07-30');
        console.log('   ---');
        console.log('   Inline:');
        console.log('   - [ ] Task title 📅 2026-07-30');
    }
    
    return tasks;
}

scanTasks();
