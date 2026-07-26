#!/bin/bash
# 🦋 DaziaAI Automatic Updater
# This script updates the bot codebase from GitHub without losing your local configs (.env).

set -e

# Change to the repository directory
cd "$(dirname "$0")"

echo "🦋 Starting DaziaAI Update..."

# Ensure git is ignoring .env changes locally
git update-index --skip-worktree .env || true

# Check if there are untracked or modified files (excluding untracked config files like docker-compose.yml)
if ! git diff-index --quiet HEAD --; then
  echo "📦 Local changes detected. Stashing changes..."
  git stash
  HAS_STASH=true
else
  HAS_STASH=false
fi

echo "📥 Pulling latest updates from GitHub..."
git pull

if [ "$HAS_STASH" = true ]; then
  echo "📤 Restoring your local code modifications..."
  git stash pop || echo "⚠️ Warning: Conflicts occurred when restoring your changes. You may need to inspect manual changes."
fi

echo "🐳 Rebuilding and restarting Docker containers..."
docker-compose down
docker-compose up -d --build

echo "✅ Update complete! Checking bot logs..."
sleep 3
docker logs daziaai-bot --tail 20
