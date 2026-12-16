#!/bin/bash

cd ~/DaziaAI

echo "🔧 Fixing import paths..."

# Fix core files that import from tools
sed -i 's|from "./tools/|from "../tools/|g' src/core/*.ts
sed -i 's|import "./tools/|import "../tools/|g' src/core/*.ts

# Fix core files that import from skills
sed -i 's|from "./skills/|from "../skills/|g' src/core/*.ts

# Fix skill files that import from core
sed -i 's|from "./config.js"|from "../../core/config.js"|g' src/skills/*/*.ts
sed -i 's|from "./llm.js"|from "../../core/llm.js"|g' src/skills/*/*.ts
sed -i 's|from "./memory.js"|from "../../core/memory.js"|g' src/skills/*/*.ts

# Fix tools that import from core
sed -i 's|from "../memory.js"|from "../core/memory.js"|g' src/tools/*.ts
sed -i 's|from "../config.js"|from "../core/config.js"|g' src/tools/*.ts

echo "✅ Import paths fixed!"
