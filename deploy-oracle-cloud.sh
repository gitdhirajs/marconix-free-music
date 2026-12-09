#!/usr/bin/env bash
set -euo pipefail

# MarconiX - Oracle Cloud (Ubuntu ARM64/AMD64) 24/7 Web Deployment Script
# Run on your Oracle Cloud VM:
#   chmod +x deploy-oracle-cloud.sh
#   sudo ./deploy-oracle-cloud.sh [optional-domain-for-https]
#
# Example (with free Let's Encrypt HTTPS):
#   sudo ./deploy-oracle-cloud.sh radio.yourdomain.com
# Example (IP-only HTTP on port 80):
#   sudo ./deploy-oracle-cloud.sh

DOMAIN="${1:-}"
APP_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_USER="${SUDO_USER:-ubuntu}"

echo "=== [1/5] Installing Node.js 22 LTS and Caddy ==="
apt-get update -y
apt-get install -y curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v//' | cut -d. -f1)" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -y
  apt-get install -y caddy
fi

echo "=== [2/5] Installing dependencies & building MarconiX production bundle ==="
cd "$APP_DIR"
chown -R "${APP_USER}:${APP_USER}" "$APP_DIR"
sudo -u "$APP_USER" npm install --include=dev
sudo -u "$APP_USER" npm run build

echo "=== [3/5] Creating systemd service (auto-start 24/7) ==="
# Stop legacy service if upgrading an existing VM so port 3000 is free
if systemctl list-unit-files | grep -q '^vintageradio\.service'; then
  systemctl disable --now vintageradio || true
fi

cat >/etc/systemd/system/marconix.service <<EOF
[Unit]
Description=MarconiX Live World Radio Server
After=network.target

[Service]
Type=simple
User=${APP_USER}
WorkingDirectory=${APP_DIR}
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=$(command -v npx) tsx server.ts --prod --host 127.0.0.1 --port 3000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable marconix
systemctl restart marconix

echo "=== [4/5] Configuring Caddy reverse proxy (ports 80/443) ==="
if [ -n "$DOMAIN" ]; then
  cat >/etc/caddy/Caddyfile <<EOF
${DOMAIN} {
    reverse_proxy 127.0.0.1:3000 {
        flush_interval -1
    }
}
EOF
else
  cat >/etc/caddy/Caddyfile <<EOF
:80 {
    reverse_proxy 127.0.0.1:3000 {
        flush_interval -1
    }
}
EOF
fi

systemctl enable --now caddy
systemctl reload caddy

echo "=== [5/5] Opening Ubuntu firewall ports 80 and 443 ==="
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp
  ufw allow 443/tcp
fi
if command -v iptables >/dev/null 2>&1; then
  iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT 2>/dev/null || true
  iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT 2>/dev/null || true
  command -v netfilter-persistent >/dev/null 2>&1 && netfilter-persistent save 2>/dev/null || true
fi

echo ""
echo "============================================================"
echo "  MarconiX is LIVE 24/7 on Oracle Cloud!"
if [ -n "$DOMAIN" ]; then
  echo "  Open on Phone / Safari / Tablet / PC: https://${DOMAIN}"
else
  PUBLIC_IP="$(curl -fsSL https://api.ipify.org 2>/dev/null || echo '<YOUR_ORACLE_PUBLIC_IP>')"
  echo "  Open on Phone / Safari / Tablet / PC: http://${PUBLIC_IP}"
  echo "  Tip: Point a free DuckDNS or custom domain to ${PUBLIC_IP} and re-run:"
  echo "       sudo ./deploy-oracle-cloud.sh yourname.duckdns.org"
  echo "       for automatic free Let's Encrypt HTTPS."
fi
echo "  Also ensure ports 80 & 443 are allowed in your OCI VCN Security List."
echo "  Logs: sudo journalctl -u marconix -f"
echo "============================================================"
