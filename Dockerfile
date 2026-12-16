FROM node:22-slim

WORKDIR /app

# Install system dependencies for native modules
RUN apt-get update && apt-get install -y \
    curl \
    git \
    ca-certificates \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# Install modern Docker CLI (overcomes 1.41 vs 1.44 daemon API errors)
RUN curl -fsSL -o /tmp/docker.tgz https://download.docker.com/linux/static/stable/x86_64/docker-27.4.1.tgz && \
    tar -xzf /tmp/docker.tgz -C /tmp && \
    mv /tmp/docker/docker /usr/local/bin/docker && \
    chmod +x /usr/local/bin/docker && \
    rm -rf /tmp/docker /tmp/docker.tgz

# Copy package files first for better caching
COPY package.json ./

# Install dependencies (including native modules)
RUN npm install

# Copy the rest of the source
COPY . .

# Build the TypeScript project
RUN npm run build

# Default command (stdbuf -oL for unbuffered stdout in Docker logs)
CMD ["stdbuf", "-oL", "node", "dist/core/index.js"]
