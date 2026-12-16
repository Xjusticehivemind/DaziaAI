#!/bin/bash

cd ~/DaziaAI

echo "🔧 Fixing DaziaAI container..."

# 1. Stop everything
docker-compose down -v

# 2. Remove old image if exists
docker rmi -f daziaai-daziaai 2>/dev/null
docker rmi -f daziaai_daziaai 2>/dev/null

# 3. Check Dockerfile
echo "📝 Dockerfile CMD:"
grep "CMD" Dockerfile

# 4. Build with full output
echo "🔨 Building..."
docker-compose build --no-cache daziaai 2>&1 | tee build.log

# 5. Check if build succeeded
if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
else
    echo "❌ Build failed. Check build.log"
    cat build.log | grep -i error
    exit 1
fi

# 6. Start the container
echo "🚀 Starting container..."
docker-compose up -d daziaai

# 7. Check if container is running
sleep 2
if docker ps | grep -q daziaai-bot; then
    echo "✅ Container is running!"
    docker-compose logs --tail 20 daziaai
else
    echo "❌ Container failed to start. Showing logs:"
    docker logs daziaai-bot 2>&1 || echo "No logs available"
    docker-compose logs daziaai
fi
