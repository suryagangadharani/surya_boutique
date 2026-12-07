# Surya Boutique — Self-Hosted Next.js Royal Bridal Gallery

Royal Indian bridal boutique website & design studio for **Surya Boutique (Jangareddygudem, Andhra Pradesh)** built with Next.js 15, React 19, PostgreSQL (`pg`), Sharp image processing, and persistent Docker storage (`/app/uploads`).

## Architecture
- **Frontend & API:** Next.js App Router (`output: 'standalone'`)
- **Database:** Self-hosted PostgreSQL 16/17 via `pg` connection pool (`db/schema.sql`, `lib/db.js`)
- **Image Storage:** Persistent Docker volume mounted at `/app/uploads` (`designs`, `categories`, `banners`, `branding`) served via `/api/images/[folder]/[filename]`
- **Image Optimization:** `sharp` (auto-EXIF rotation, WebP optimization preserving Maggam beadwork detail, 720px card thumbnails) + `heic-convert` / `heic2any` for iPhone HEIC/HEIF photos
- **Auth:** JWT HTTP-only `sb_session` cookie (`jose`), login rate limiting, same-origin CSRF check
- **Health Check:** `GET /api/health` (checks app, PostgreSQL `SELECT 1`, and writable `/app/uploads`)

## Local Development

```bash
cp .env.example .env.local
# Fill DATABASE_URL, ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET, UPLOAD_DIR=./uploads
npm install
npm run dev
```

## Local Docker Compose Testing

```bash
# Set ADMIN_PASSWORD and SESSION_SECRET in shell or .env
docker compose up -d --build
# Run initial schema check if needed:
docker compose exec app node scripts/migrate-db.mjs
```

## Coolify VPS Deployment & Neon Migration
See [DEPLOYMENT.md](./DEPLOYMENT.md) for the complete step-by-step VPS & Coolify setup, Neon database migration (`scripts/migrate-db.mjs`), Vercel Blob image migration (`scripts/migrate-images.mjs`), automated daily backup scripts (`scripts/backup-db.sh`, `scripts/backup-uploads.sh`), restore procedure (`scripts/restore.sh`), and JRG Chicken (`jrgchicken.in`) isolation checklist.
