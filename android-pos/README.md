# Android POS (Kasir & Barista)

App Android untuk kasir dan barista. Mendukung mode offline.

## Stack
- Kotlin + Jetpack Compose
- Room (SQLite lokal)
- Retrofit + OkHttp
- Socket.io client
- ESC/POS printer

## Build
```bash
./gradlew assembleDebug
```

## Mode Offline
- Semua transaksi disimpan di Room
- Sync via `sync_queue` saat online
- Idempotency key per transaksi

## Printer
- Bluetooth 58mm/80mm
- Library ESC/POS

## Release
```bash
./gradlew assembleRelease
```
