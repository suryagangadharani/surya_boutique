#!/usr/bin/env node
/**
 * Idempotent VPS image migration script:
 * 1. Reads external image URLs (e.g. Vercel Blob) from PostgreSQL.
 * 2. Downloads each image with retries & backoff.
 * 3. Validates magic bytes and optimizes via Sharp into UPLOAD_DIR.
 * 4. Updates PostgreSQL records to local /api/images/... paths (preserving IDs & metadata).
 * 5. Verifies saved files exist on disk and never deletes original Vercel Blob objects.
 */

import fs from 'node:fs/promises';
import pg from 'pg';
import {
  detectImageKind,
  processAndSaveImage,
  resolveLocalImagePath,
} from '../lib/storage.js';

const { Pool } = pg;

const DATABASE_URL = process.env.TARGET_DATABASE_URL || process.env.DATABASE_URL || '';
if (!DATABASE_URL) {
  console.error('Error: DATABASE_URL is required.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  max: 4,
  ssl: /sslmode=require/i.test(DATABASE_URL) ? { rejectUnauthorized: false } : false,
});

async function downloadWithRetry(url, attempts = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const arr = await res.arrayBuffer();
      return Buffer.from(arr);
    } catch (err) {
      lastErr = err;
      if (attempt < attempts) {
        const delayMs = 1000 * 2 ** (attempt - 1);
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }
  throw lastErr;
}

async function verifySavedFile(apiImagePath) {
  const parts = String(apiImagePath || '').replace(/^\/api\/images\//, '').split('/');
  if (parts.length !== 2) return false;
  const resolved = resolveLocalImagePath(parts[0], parts[1]);
  if (!resolved) return false;
  const stat = await fs.stat(resolved);
  return stat.isFile() && stat.size > 0;
}

function isRemoteUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

async function migrateItem({ table, idLabel, rowId, url, folder, idPrefix, generateThumb, onUpdate }) {
  if (!isRemoteUrl(url)) {
    return 'skipped';
  }

  try {
    const buffer = await downloadWithRetry(url);
    const kind = detectImageKind(buffer);
    if (!kind) {
      throw new Error(`Invalid image magic bytes from ${url}`);
    }

    const saved = await processAndSaveImage({
      buffer,
      folder,
      id: idPrefix,
      generateThumb,
    });

    const okMain = await verifySavedFile(saved.imageUrl);
    const okThumb = !saved.thumbnailUrl || (await verifySavedFile(saved.thumbnailUrl));
    if (!okMain || !okThumb) {
      throw new Error(`Verification failed for saved file ${saved.imageUrl}`);
    }

    await onUpdate(saved);
    console.log(`[OK] ${table} (${idLabel}=${rowId}) -> ${saved.imageUrl}`);
    return 'migrated';
  } catch (err) {
    console.error(`[FAIL] ${table} (${idLabel}=${rowId}) ${url}: ${err.message}`);
    return 'failed';
  }
}

async function main() {
  const summary = { migrated: 0, skipped: 0, failed: 0 };

  const bump = (result) => {
    summary[result] = (summary[result] || 0) + 1;
  };

  // 1. Designs
  const designs = await pool.query('SELECT id, image, thumbnail FROM designs ORDER BY created_at ASC');
  for (const row of designs.rows) {
    const res = await migrateItem({
      table: 'designs',
      idLabel: 'id',
      rowId: row.id,
      url: row.image,
      folder: 'designs',
      idPrefix: row.id,
      generateThumb: true,
      onUpdate: async (saved) => {
        await pool.query('UPDATE designs SET image = $1, thumbnail = $2 WHERE id = $3', [
          saved.imageUrl,
          saved.thumbnailUrl,
          row.id,
        ]);
      },
    });
    bump(res);
  }

  // 2. Categories
  const categories = await pool.query('SELECT id, cover_image FROM categories ORDER BY sort_order ASC');
  for (const row of categories.rows) {
    const res = await migrateItem({
      table: 'categories',
      idLabel: 'id',
      rowId: row.id,
      url: row.cover_image,
      folder: 'categories',
      idPrefix: row.id,
      generateThumb: false,
      onUpdate: async (saved) => {
        await pool.query('UPDATE categories SET cover_image = $1 WHERE id = $2', [
          saved.imageUrl,
          row.id,
        ]);
      },
    });
    bump(res);
  }

  // 3. Banners
  const banners = await pool.query('SELECT id, image FROM banners ORDER BY sort_order ASC');
  for (const row of banners.rows) {
    const res = await migrateItem({
      table: 'banners',
      idLabel: 'id',
      rowId: row.id,
      url: row.image,
      folder: 'banners',
      idPrefix: row.id,
      generateThumb: false,
      onUpdate: async (saved) => {
        await pool.query('UPDATE banners SET image = $1 WHERE id = $2', [saved.imageUrl, row.id]);
      },
    });
    bump(res);
  }

  // 4. Branding / Craftsmanship site_settings images
  const settings = await pool.query(
    `SELECT key, value FROM site_settings WHERE key IN ('craft_left_image', 'craft_right_image')`
  );
  for (const row of settings.rows) {
    const res = await migrateItem({
      table: 'site_settings',
      idLabel: 'key',
      rowId: row.key,
      url: row.value,
      folder: 'branding',
      idPrefix: row.key,
      generateThumb: false,
      onUpdate: async (saved) => {
        await pool.query('UPDATE site_settings SET value = $1, updated_at = now() WHERE key = $2', [
          saved.imageUrl,
          row.key,
        ]);
      },
    });
    bump(res);
  }

  console.log('\n[migrate-images] Summary:', summary);
  if (summary.failed > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error('[migrate-images] Fatal error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
