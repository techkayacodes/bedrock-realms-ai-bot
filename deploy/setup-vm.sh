#!/usr/bin/env bash
# One-command bootstrap for a fresh Ubuntu 24.04 cloud VM
# (Oracle Cloud Always Free VM.Standard.E2.1.Micro / A1.Flex, GCP e2-micro, Hetzner, etc.)
set -euo pipefail

echo "==> 1/4 Ensuring 2 GiB swapfile (helps 1 GB free-tier VMs build Docker cleanly)..."
if [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "==> 2/4 Installing Docker Engine & Docker Compose plugin..."
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "==> 3/4 Installing Tailscale..."
if ! command -v tailscale >/dev/null 2>&1; then
  curl -fsSL https://tailscale.com/install.sh | sudo sh
fi

echo "==> 4/4 Done!"
echo ""
echo "Next steps:"
echo "  1. Join this VM to your private Tailscale network:"
echo "       sudo tailscale up --ssh --hostname bedrock-bot-cloud"
echo "  2. Copy your .env, world-rules.json, and auth-cache/ into this repo folder."
echo "  3. Start the 24/7 bot container:"
echo "       sudo docker compose up -d --build"
echo "  4. Watch live logs:"
echo "       sudo docker logs -f --tail 40 bedrock-ai-bot"
