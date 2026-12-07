#!/usr/bin/env bash
set -euo pipefail

# Daily Persistent Image Volume Backup for Surya Boutique
# Recommended cron (3:00 AM IST): 0 3 * * * /opt/surya-boutique/scripts/backup-uploads.sh

BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/surya-boutique/uploads}"
DAILY_DIR="$BACKUP_ROOT/daily"
WEEKLY_DIR="$BACKUP_ROOT/weekly"
UPLOADS_VOLUME="${UPLOADS_VOLUME:-surya-boutique-uploads}"
RETENTION_DAILY="${RETENTION_DAILY:-7}"
RETENTION_WEEKLY="${RETENTION_WEEKLY:-4}"

mkdir -p "$DAILY_DIR" "$WEEKLY_DIR"

STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
DAY_OF_WEEK="$(date +%u)"
TMP_FILE="$DAILY_DIR/surya_uploads_${STAMP}.tar.gz.tmp"
FINAL_FILE="$DAILY_DIR/surya_uploads_${STAMP}.tar.gz"

echo "[backup-uploads] Archiving Docker volume $UPLOADS_VOLUME..."
docker run --rm \
  -v "${UPLOADS_VOLUME}:/source:ro" \
  -v "${DAILY_DIR}:/backup" \
  alpine:3.20 \
  tar -czf "/backup/surya_uploads_${STAMP}.tar.gz.tmp" -C /source .

echo "[backup-uploads] Verifying archive integrity..."
tar -tzf "$TMP_FILE" >/dev/null
mv "$TMP_FILE" "$FINAL_FILE"
echo "[backup-uploads] Verified archive: $FINAL_FILE ($(du -h "$FINAL_FILE" | cut -f1))"

if [ "$DAY_OF_WEEK" = "7" ]; then
  WEEKLY_FILE="$WEEKLY_DIR/surya_uploads_weekly_${STAMP}.tar.gz"
  cp "$FINAL_FILE" "$WEEKLY_FILE"
  echo "[backup-uploads] Weekly archive saved: $WEEKLY_FILE"
fi

# Prune old archives only after new backup is verified
find "$DAILY_DIR" -maxdepth 1 -type f -name 'surya_uploads_*.tar.gz' -mtime +"$RETENTION_DAILY" -delete
find "$WEEKLY_DIR" -maxdepth 1 -type f -name 'surya_uploads_weekly_*.tar.gz' -mtime +$((RETENTION_WEEKLY * 7)) -delete

if [ -n "${OFFSITE_RCLONE_REMOTE:-}" ] && command -v rclone >/dev/null 2>&1; then
  echo "[backup-uploads] Syncing to off-site remote $OFFSITE_RCLONE_REMOTE..."
  rclone sync "$BACKUP_ROOT" "$OFFSITE_RCLONE_REMOTE/uploads" --transfers 2
fi

echo "[backup-uploads] Completed successfully."
