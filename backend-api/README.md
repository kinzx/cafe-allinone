# Cafe Backend API

REST + WebSocket API untuk Cafe All-in-One.

## Stack
- Node.js 20 + NestJS
- PostgreSQL 15
- Redis 7
- Socket.io

## Setup Lokal
```bash
cp .env.example .env
npm install
npm run migrate
# (Opsional) isi data demo contoh:
# npm run seed
npm run start:dev
```

## Environment Variables
| Variable | Deskripsi |
|---|---|
| DATABASE_URL | PostgreSQL connection |
| REDIS_URL | Redis connection |
| JWT_SECRET | Secret JWT |
| MIDTRANS_SERVER_KEY | Payment gateway |
| S3_ENDPOINT | Object storage |

## Endpoint Utama
- `/v1/auth/*` — login
- `/v1/m/:token/*` — customer QR
- `/v1/pos/*` — kasir
- `/v1/barista/*` — barista
- `/v1/menus`, `/v1/ingredients`, `/v1/shifts`, `/v1/reports`
- `/v1/sync/batch` — offline sync

## WebSocket Events
- `order.created`, `order.status.changed`, `stock.low`, `shift.reminder`

## Deploy
```bash
docker build -t cafe-backend .
docker run --env-file .env -p 3000:3000 cafe-backend
```
