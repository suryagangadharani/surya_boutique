# Surya Boutique — Coolify & VPS Migration Guide

This guide migrates **Surya Boutique** from Vercel + Neon + Vercel Blob to your existing Coolify VPS **without affecting JRG Chicken (`jrgchicken.in`)**.

---

## 1. VPS Safety & Pre-Deployment Inspection (Read-Only)

SSH into your VPS and check available resources first. **Do not stop, restart, or prune JRG Chicken containers or volumes.**

```bash
# Check CPU cores, memory, and disk usage (read-only)
nproc
free -h
df -h

# Inspect running containers and resource usage without modifying anything
docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"
docker stats --no-stream
```

### Resource Guidance
- Ensure at least **1 GB free RAM** (or swap) and **5 GB+ free disk** before building Next.js + Sharp inside Docker.
- **Low-memory VPS option:** If free RAM is under 1.5 GB, build the Docker image in GitHub Actions or on your local machine and push to GHCR/Docker Hub so Coolify pulls a prebuilt image instead of compiling Next.js alongside `jrgchicken.in`.

---

## 2. Back Up Existing Neon Database First

Before migrating, export a full backup from Neon from your local machine or VPS:

```bash
pg_dump "YOUR_NEON_DATABASE_URL" --no-owner --no-acl -F c -f neon_surya_backup.dump
# Plain SQL compressed copy as well:
pg_dump "YOUR_NEON_DATABASE_URL" --no-owner --no-acl | gzip -9 > neon_surya_backup.sql.gz
```

Keep your existing Vercel project, Neon database, and Vercel Blob storage untouched until the VPS deployment is 100% verified.

---

## 3. Prepare Dedicated GitHub Repository

Create a **new, dedicated GitHub repository** (e.g. `surya-boutique`) — do **not** use the JRG Chicken repository.

```bash
cd surya-boutique
git init
git add .
git status   # Confirm .env.local, uploads/, backups/, and *.dump are NOT listed
git commit -m "Prepare Surya Boutique for self-hosted Coolify VPS deployment"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USER/surya-boutique.git
git push -u origin main
```

---

## 4. Coolify Project & Isolated PostgreSQL Setup

1. Open your existing **Coolify Dashboard** and select your VPS server.
2. Create a **New Project**: `Surya Boutique` with a `production` environment.
3. Add a **PostgreSQL 16 or 17** database resource inside this project:
   - Database Name: `surya_boutique`
   - Username: `surya_boutique_user`
   - Password: Generate a strong unique password (do **not** reuse JRG Chicken credentials; if using special characters in `DATABASE_URL`, URL-encode them).
   - **Do NOT make PostgreSQL publicly accessible** (keep public port disabled; internal Docker network only).
   - Confirm persistent PostgreSQL volume is enabled.
   - Note the **Internal Connection String / Hostname** shown by Coolify (e.g. `postgresql://surya_boutique_user:ENCODED_PASS@<coolify-db-service-id>:5432/surya_boutique`).

4. Add a **New Application** resource in the same `Surya Boutique` -> `production` environment:
   - Source: Connect your `surya-boutique` GitHub repository (`main` branch).
   - Enable **Automatic Deployment** on push to `main`.
   - Build Pack: **Dockerfile**.
   - Internal Port: **`3000`** (do **not** bind host port `3000`; Coolify's proxy routes HTTP/HTTPS to container port `3000`).
   - Persistent Storage Volume:
     - Volume Name: `surya-boutique-uploads`
     - Container Destination Path: **`/app/uploads`**
   - Health Check Path: **`/api/health`** (expected HTTP `200`).
   - Resource Limits (recommended starting cap so JRG Chicken stays protected):
     - Memory limit: `768M`–`1024M`
     - CPU limit: `1.0` core

5. Set **Environment Variables** in Coolify (never commit real secrets to Git):

```env
NODE_ENV=production
HOSTNAME=0.0.0.0
PORT=3000

DATABASE_URL=postgresql://surya_boutique_user:ENCODED_PASS@COOLIFY_DB_HOST:5432/surya_boutique

ADMIN_USERNAME=admin
ADMIN_PASSWORD=YOUR_STRONG_ADMIN_PASSWORD
SESSION_SECRET=GENERATE_WITH_OPENSSL_RAND_HEX_32

UPLOAD_DIR=/app/uploads
MAX_UPLOAD_SIZE_MB=10

NEXT_PUBLIC_SITE_URL=https://YOUR_TEMP_OR_FINAL_DOMAIN
NEXT_PUBLIC_WHATSAPP_NUMBER=918500441833
NEXT_PUBLIC_INSTAGRAM_URL=https://www.instagram.com/Surya_Boutique_Jrg/
```

Generate `SESSION_SECRET`:
```bash
openssl rand -hex 32
```

6. Deploy the application on a **temporary test domain** (e.g., Coolify's auto-generated `sslip.io` domain or a staging subdomain) and inspect the build & runtime logs.

---

## 5. Migrate Existing Neon Records & Vercel Blob Images

Once the Coolify app container and PostgreSQL container are healthy:

1. Open a terminal inside the running `surya-boutique` app container (via Coolify Terminal or `docker exec -it <container> sh`).
2. Run the non-destructive database migration script (temporarily pass `SOURCE_DATABASE_URL` in your shell, never saved in image):

```bash
SOURCE_DATABASE_URL="YOUR_NEON_DATABASE_URL" node scripts/migrate-db.mjs
```

Verify the printed source vs. destination record counts match for `designs`, `categories`, `banners`, and `site_settings`.

3. Run the idempotent image migration script inside the container to download existing Vercel Blob images into `/app/uploads`, optimize them to WebP + thumbnails via Sharp, and update PostgreSQL records:

```bash
node scripts/migrate-images.mjs
```

Confirm zero failed items and verify `/app/uploads/designs/` contains the migrated `.webp` and `-thumb.webp` files.

---

## 6. Custom Domain & HTTPS Configuration

> **Important:** Do **not** touch any DNS or Coolify settings for `jrgchicken.in`.

1. Add DNS records for your new Surya Boutique domain:
   - `A` record: `@` -> `<YOUR_VPS_IPV4>`
   - Optional `A` or `CNAME` record: `www` -> `<YOUR_VPS_IPV4>` (or `@`)
   - If using Cloudflare Proxy (orange cloud), set Cloudflare SSL/TLS mode to **Full (strict)**.
2. In Coolify Application -> **Domains**:
   - Set `https://yourdomain.com` (and optionally `https://www.yourdomain.com`).
   - Update `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` in Coolify environment variables and redeploy.
   - Coolify's reverse proxy automatically provisions **Let's Encrypt SSL** and redirects HTTP -> HTTPS.

---

## 7. Automated Backups & Log Rotation

Copy the backup scripts onto the VPS (e.g. `/opt/surya-boutique/scripts/`) outside JRG Chicken's folders, make them executable, and configure cron (2:00 AM IST = `20:30 UTC` previous day if VPS clock is UTC, or `0 2 * * *` if VPS TZ is `Asia/Kolkata`):

```bash
chmod +x /opt/surya-boutique/scripts/backup-db.sh /opt/surya-boutique/scripts/backup-uploads.sh /opt/surya-boutique/scripts/restore.sh

# Edit crontab (example assumes VPS timezone is Asia/Kolkata)
crontab -e
```

```cron
0 2 * * * DB_CONTAINER=<your-coolify-db-container> /opt/surya-boutique/scripts/backup-db.sh >> /var/log/surya-backup-db.log 2>&1
0 3 * * * UPLOADS_VOLUME=surya-boutique-uploads /opt/surya-boutique/scripts/backup-uploads.sh >> /var/log/surya-backup-uploads.log 2>&1
```

For off-site protection against complete VPS failure, configure an encrypted `rclone` remote (`OFFSITE_RCLONE_REMOTE=crypt-remote:surya-boutique`).

### Restore Procedure

```bash
/opt/surya-boutique/scripts/restore.sh \
  --db /var/backups/surya-boutique/db/daily/surya_boutique_YYYY-MM-DD_HH-MM-SS.sql.gz \
  --uploads /var/backups/surya-boutique/uploads/daily/surya_uploads_YYYY-MM-DD_HH-MM-SS.tar.gz
```

### Docker Log Rotation (Optional VPS-Wide `/etc/docker/daemon.json` Check)
Verify Docker log limits so container logs never fill disk:
```json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

---

## 8. Rollback Plan

- If anything fails during testing on the temporary domain, **keep DNS pointed to Vercel** and keep Neon + Vercel Blob intact.
- Only decommission Vercel/Neon/Blob after every checklist item in Section 20 (homepage, mobile, categories, admin login, multi-upload, HEIC conversion, persistence across container restart & redeploy, backups, and `jrgchicken.in` uptime) is verified.
