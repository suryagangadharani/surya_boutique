#!/usr/bin/env bash
set -euo pipefail

# Restore Surya Boutique PostgreSQL backup and/or Uploads archive
# Usage:
#   ./scripts/restore.sh --db /var/backups/surya-boutique/db/daily/surya_boutique_YYYY-MM-DD.sql.gz
#   ./scripts/restore.sh --uploads /var/backups/surya-boutique/uploads/daily/surya_uploads_YYYY-MM-DD.tar.gz

DB_CONTAINER="${DB_CONTAINER:-surya-boutique-db}"
DB_NAME="${DB_NAME:-surya_boutique}"
DB_USER="${DB_USER:-surya_boutique_user}"
UPLOADS_VOLUME="${UPLOADS_VOLUME:-surya-boutique-uploads}"

DB_FILE=""
UPLOADS_FILE=""

while [ $# -gt 0 ]; do
  case "$1" in
    --db)
      DB_FILE="$2"
      shift 2
      ;;
    --uploads)
      UPLOADS_FILE="$2"
      shift 2
      ;;
    *)
      echo "Unknown argument: $1"
      exit 1
      ;;
  esac
done

if [ -z "$DB_FILE" ] && [ -z "$UPLOADS_FILE" ]; then
  echo "Provide --db <file.sql.gz> and/or --uploads <file.tar.gz>"
  exit 1
fi

if [ -n "$DB_FILE" ]; then
  echo "[restore] Verifying $DB_FILE..."
  gzip -t "$DB_FILE"
  echo "[restore] Restoring PostgreSQL database $DB_NAME..."
  gunzip -c "$DB_FILE" | docker exec -i "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME"
  echo "[restore] Database restore complete."
fi

if [ -n "$UPLOADS_FILE" ]; then
  echo "[restore] Verifying $UPLOADS_FILE..."
  tar -tzf "$UPLOADS_FILE" >/dev/null
  BACKUP_DIR="$(cd "$(dirname "$UPLOADS_FILE")" && pwd)"
  BACKUP_BASE="$(basename "$UPLOADS_FILE")"
  echo "[restore] Restoring uploads volume $UPLOADS_VOLUME..."
  docker run --rm \
    -v "${UPLOADS_VOLUME}:/target" \
    -v "${BACKUP_DIR}:/backup:ro" \
    alpine:3.20 \
    sh -c "tar -xzf \"/backup/${BACKUP_BASE}\" -C /target"
  echo "[restore] Uploads restore complete."
fi
