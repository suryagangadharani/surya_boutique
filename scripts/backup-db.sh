#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL Backup for Surya Boutique (isolated from any other VPS apps)
# Recommended cron (2:00 AM IST): 0 2 * * * /opt/surya-boutique/scripts/backup-db.sh

BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/surya-boutique/db}"
DAILY_DIR="$BACKUP_ROOT/daily"
WEEKLY_DIR="$BACKUP_ROOT/weekly"
DB_CONTAINER="${DB_CONTAINER:-surya-boutique-db}"
DB_NAME="${DB_NAME:-surya_boutique}"
DB_USER="${DB_USER:-surya_boutique_user}"
RETENTION_DAILY="${RETENTION_DAILY:-7}"
RETENTION_WEEKLY="${RETENTION_WEEKLY:-4}"

mkdir -p "$DAILY_DIR" "$WEEKLY_DIR"

STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
DAY_OF_WEEK="$(date +%u)" # 7 = Sunday
TMP_FILE="$DAILY_DIR/surya_boutique_${STAMP}.sql.gz.tmp"
FINAL_FILE="$DAILY_DIR/surya_boutique_${STAMP}.sql.gz"

echo "[backup-db] Dumping $DB_NAME from container $DB_CONTAINER..."
docker exec "$DB_CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" --no-owner --no-acl | gzip -9 > "$TMP_FILE"

echo "[backup-db] Verifying gzip integrity..."
gzip -t "$TMP_FILE"
mv "$TMP_FILE" "$FINAL_FILE"
echo "[backup-db] Verified backup: $FINAL_FILE ($(du -h "$FINAL_FILE" | cut -f1))"

# Weekly snapshot on Sundays
if [ "$DAY_OF_WEEK" = "7" ]; then
  WEEKLY_FILE="$WEEKLY_DIR/surya_boutique_weekly_${STAMP}.sql.gz"
  cp "$FINAL_FILE" "$WEEKLY_FILE"
  echo "[backup-db] Weekly snapshot saved: $WEEKLY_FILE"
fi

# Only prune older backups AFTER verifying the new backup succeeded
find "$DAILY_DIR" -maxdepth 1 -type f -name 'surya_boutique_*.sql.gz' -mtime +"$RETENTION_DAILY" -delete
find "$WEEKLY_DIR" -maxdepth 1 -type f -name 'surya_boutique_weekly_*.sql.gz' -mtime +$((RETENTION_WEEKLY * 7)) -delete

# Optional encrypted off-site sync (e.g., rclone crypt remote)
if [ -n "${OFFSITE_RCLONE_REMOTE:-}" ] && command -v rclone >/dev/null 2>&1; then
  echo "[backup-db] Syncing to off-site remote $OFFSITE_RCLONE_REMOTE..."
  rclone sync "$BACKUP_ROOT" "$OFFSITE_RCLONE_REMOTE/db" --transfers 2
fi

echo "[backup-db] Completed successfully."
