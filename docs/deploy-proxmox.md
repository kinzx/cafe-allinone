# Panduan Deploy Cafe All-in-One di Proxmox + Cloudflare Tunnel

## 1. Buat VM Ubuntu di Proxmox
Di web UI Proxmox (`Create VM`):
- **OS**: Ubuntu Server 24.04 LTS ISO
- **CPU**: 2 core
- **Memory**: 4096 MiB (4 GB)
- **Disk**: 40 GB
- Aktifkan SSH saat instalasi, lalu masuk ke VM lewat SSH.

## 2. Install Docker & Git di VM Ubuntu
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ca-certificates
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker
```

## 3. Clone Repositori & Isi Environment
```bash
git clone https://github.com/kinzx/cafe-allinone.git
cd cafe-allinone

cp backend-api/.env.example backend-api/.env
cp infra/.env.example infra/.env
```

Edit dua file berikut:
- **`backend-api/.env`**: isi `JWT_SECRET` acak, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`, dan `CORS_ORIGIN` (misal `https://order.domainanda.com,https://dash.domainanda.com`).
- **`infra/.env`**: isi `POSTGRES_PASSWORD`, `PUBLIC_API_URL`, `PUBLIC_WS_URL`, `PUBLIC_CUSTOMER_URL`, dan `CLOUDFLARE_TUNNEL_TOKEN`.

## 4. Buat Cloudflare Tunnel (`cloudflared`)
1. Buka **Cloudflare Dashboard → Zero Trust → Networks → Tunnels**.
2. Klik **Create a tunnel → Cloudflared**, beri nama `cafe-allinone`.
3. Salin **Token** tunnel ke `CLOUDFLARE_TUNNEL_TOKEN` di `infra/.env`.
4. Di tab **Public Hostname**, tambahkan 3 rute:
   - `api.domainanda.com` → `HTTP` → `api:3000`
   - `order.domainanda.com` → `HTTP` → `web-customer:3000`
   - `dash.domainanda.com` → `HTTP` → `web-dashboard:80`

## 5. Jalankan Semua Service
- **Dengan Cloudflare Tunnel (Production/Public HTTPS)**:
  ```bash
  cd infra
  docker compose --profile cloudflare up -d --build
  ```
- **Tanpa Cloudflare Tunnel (Jaringan lokal / Tailscale saja)**:
  ```bash
  cd infra
  docker compose up -d --build
  ```

Cek status container dan health check API:
```bash
docker compose ps
curl http://localhost:3000/v1/health
```

## 6. Hubungkan Webhook Midtrans
Di Dashboard Midtrans (**Settings → Payment → Notification URL**), isi:
```text
https://api.domainanda.com/v1/payments/webhook/midtrans
```

## 7. Keamanan Sebelum Go-Live
- Segera ganti PIN default (`123456`) pada 4 akun seed awal (`Owner`, `Manager`, `Kasir 1`, `Barista 1`).
- Aktifkan jadwal **Backup VM** harian di Proxmox.
