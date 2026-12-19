#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/opt/cafe-backups"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="${POSTGRES_DB:-cafe_db}"
DB_USER="${POSTGRES_USER:-cafe}"
RETENTION_DAYS=30

mkdir -p "$BACKUP_DIR"

echo "[$(date)] Backup database..."
docker exec cafe-postgres pg_dump -U "$DB_USER" "$DB_NAME" \
  | gzip > "$BACKUP_DIR/db_${DATE}.sql.gz"

echo "[$(date)] Backup uploads..."
if [ -d /opt/cafe-uploads ]; then
  tar -czf "$BACKUP_DIR/uploads_${DATE}.tar.gz" -C /opt cafe-uploads
fi

echo "[$(date)] Hapus backup lama (> ${RETENTION_DAYS} hari)..."
find "$BACKUP_DIR" -type f -mtime +${RETENTION_DAYS} -delete

echo "[$(date)] Backup selesai."
ls -lh "$BACKUP_DIR" | tail -n 5
