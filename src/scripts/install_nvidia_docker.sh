#!/bin/bash
set -e

echo "Starting NVIDIA Toolkit Installation and Docker Migration..."

# Stop and disable native Ollama to avoid port 11434 conflicts
echo "Stopping native Ollama service..."
sudo systemctl disable --now ollama || true

# Add the NVIDIA Container Toolkit repository
echo "Adding NVIDIA repository..."
curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg --yes
curl -s -L https://nvidia.github.io/libnvidia-container/stable/deb/nvidia-container-toolkit.list | \
  sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
  sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list

# Install Nvidia Container Toolkit
echo "Installing NVIDIA Container Toolkit..."
sudo apt-get update
sudo apt-get install -y nvidia-container-toolkit

# Configure the runtime for Docker
echo "Configuring NVIDIA runtime for Docker..."
sudo nvidia-ctk runtime configure --runtime-docker

# Restart Docker
echo "Restarting Docker daemon..."
sudo systemctl restart docker

# Start Docker Compose with the new Ollama container
echo "Starting DaziaAI stack with GPU-enabled Ollama..."
cd /home/skynetmtrix/DaziaAI
docker-compose up -d

echo "Done! Run 'docker exec ollama nvidia-smi' to verify."
