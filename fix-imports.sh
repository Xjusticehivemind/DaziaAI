#!/bin/bash
cd ~/DaziaAI

echo "🔧 Fixing import paths..."

# Core files
sed -i 's|from "./tools/index.js"|from "../tools/index.js"|g' src/core/agent.ts
sed -i 's|from "../../skills/tasks/taskReminder.js"|from "../skills/tasks/taskReminder.js"|g' src/core/bot.ts
sed -i 's|from "./voice.js"|from "../skills/communication/voice.js"|g' src/core/bot.ts
sed -i 's|from "./taskReminder.js"|from "../skills/tasks/taskReminder.js"|g' src/core/bot.ts
sed -i 's|from "./heartbeat.js"|from "../skills/tasks/heartbeat.js"|g' src/core/index.ts
sed -i 's|from "./tools/index.js"|from "../tools/index.js"|g' src/core/mcp.ts

# Skills files
sed -i 's|from "./config.js"|from "../../core/config.js"|g' src/skills/communication/voice.ts
sed -i 's|from "./llm.js"|from "../../core/llm.js"|g' src/skills/personal/journalAnalyzer.ts
sed -i 's|from "./llm.js"|from "../../core/llm.js"|g' src/skills/research/newSMonitor.ts
sed -i 's|from "./llm.js"|from "../../core/llm.js"|g' src/skills/research/selfImprovement.ts
sed -i 's|from "./tools/index.js"|from "../../tools/index.js"|g' src/skills/research/selfImprovement.ts

# Tools files
sed -i 's|from "../memory.js"|from "../core/memory.js"|g' src/tools/*.ts
sed -i 's|from "../config.js"|from "../core/config.js"|g' src/tools/*.ts

echo "✅ Import paths fixed!"
echo "Now run: npm run build"
