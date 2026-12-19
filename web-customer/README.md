# Web Customer (QR Order)

Web untuk customer scan QR meja.

## Stack
- Next.js 14 (App Router)
- Tailwind CSS
- Socket.io client

## Setup
```bash
cp .env.example .env.local
npm install
npm run dev
```

## URL
- `http://localhost:3001/m/:token`

## Environment
| Variable | Deskripsi |
|---|---|
| NEXT_PUBLIC_API_URL | Backend API URL |
| NEXT_PUBLIC_WS_URL | WebSocket URL |

## Deploy
Vercel / Docker.
