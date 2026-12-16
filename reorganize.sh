#!/bin/bash

# Navigate to the project directory
cd ~/DaziaAI

echo "📁 Starting DaziaAI folder reorganization..."

# Step 1: Create all new directories
echo "📂 Creating new folder structure..."
mkdir -p src/core
mkdir -p src/skills/{system,tasks,communication,automation,research,personal}
mkdir -p src/scripts
mkdir -p src/services
mkdir -p archive

# Step 2: Move core files to src/core/
echo "📦 Moving core files to src/core/..."
mv src/agent.ts src/core/ 2>/dev/null
mv src/bot.ts src/core/ 2>/dev/null
mv src/config.ts src/core/ 2>/dev/null
mv src/index.ts src/core/ 2>/dev/null
mv src/llm.ts src/core/ 2>/dev/null
mv src/memory.ts src/core/ 2>/dev/null
mv src/mcp.ts src/core/ 2>/dev/null

# Step 3: Move skill files to src/skills/
echo "🧠 Moving skill files to src/skills/..."

# Task management skills
mv src/heartbeat.ts src/skills/tasks/ 2>/dev/null
mv src/taskReminder.ts src/skills/tasks/ 2>/dev/null

# Personal assistant skills
mv src/journalAnalyzer.ts src/skills/personal/ 2>/dev/null
mv src/calendarAuth.ts src/skills/personal/ 2>/dev/null

# Automation skills
mv src/githubUpdater.ts src/skills/automation/ 2>/dev/null
mv src/serviceMaintenance.ts src/skills/system/ 2>/dev/null

# Research skills
mv src/selfImprovement.ts src/skills/research/ 2>/dev/null
mv src/newSMonitor.ts src/skills/research/ 2>/dev/null

# Communication skills
mv src/voice.ts src/skills/communication/ 2>/dev/null

# Step 4: Move scripts to src/scripts/
echo "🔧 Moving scripts to src/scripts/..."
mv test-scan src/scripts/test-scan.js 2>/dev/null
mv update.sh src/scripts/ 2>/dev/null
mv install_nvidia_docker.sh src/scripts/ 2>/dev/null

# Step 5: Move misc files
echo "📄 Moving miscellaneous files..."
mv DeepSeek_Logic_Subworkflows.md.md templates/ 2>/dev/null

# Step 6: Archive nested project
echo "📦 Archiving nested project..."
mv DaziaAIbotnet archive/ 2>/dev/null

# Step 7: Copy .agents/skills if they exist and have content
if [ -d ".agents/skills" ]; then
    echo "📚 Copying .agents/skills to src/skills/..."
    cp -r .agents/skills/* src/skills/ 2>/dev/null
fi

# Step 8: Create .ssh directory if needed
if [ ! -d ".ssh" ]; then
    echo "🔑 Creating .ssh directory..."
    mkdir -p .ssh
fi

# Step 9: Check if any files were left behind
echo "🔍 Checking for any files still in src/ that need organizing..."
echo "Files remaining in src/:"
ls -la src/ | grep -E "\.ts$|\.js$" | grep -v "dist"

echo ""
echo "✅ Reorganization complete!"
echo ""
echo "📊 New Structure:"
echo "  ├── src/"
echo "  │   ├── core/     (6 files - agent, bot, config, index, llm, memory, mcp)"
echo "  │   ├── skills/   (8+ files organized by category)"
echo "  │   ├── tools/    (14 tools - untouched)"
echo "  │   ├── scripts/  (3 scripts)"
echo "  │   └── services/ (empty - for future use)"
echo "  ├── templates/    (77 templates)"
echo "  ├── n8n-workflows/"
echo "  ├── data/"
echo "  ├── archive/      (old/backup files)"
echo "  └── .ssh/         (SSH keys)"
echo ""
echo "⚠️  IMPORTANT: You'll need to update import paths in the moved files."
echo "Run 'grep -r \"from \\\"\\./\" src/core/ src/skills/' to find imports that need updating."
