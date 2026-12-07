#!/usr/bin/env node
/**
 * Non-destructive PostgreSQL migration script:
 * Copies designs, categories, banners, and site_settings from Neon (SOURCE_DATABASE_URL)
 * into self-hosted VPS PostgreSQL (TARGET_DATABASE_URL or DATABASE_URL).
 * Safe to rerun: preserves existing IDs and skips duplicate records.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

const SOURCE_URL = process.env.SOURCE_DATABASE_URL || '';
const TARGET_URL = process.env.TARGET_DATABASE_URL || process.env.DATABASE_URL || '';

if (!TARGET_URL) {
  console.error('Error: Set TARGET_DATABASE_URL or DATABASE_URL.');
  process.exit(1);
}

function makePool(connectionString, forceSslIfCloud = false) {
  const needsSsl =
    /sslmode=require/i.test(connectionString) ||
    (forceSslIfCloud && /neon\.tech/i.test(connectionString));
  return new Pool({
    connectionString,
    max: 4,
    ssl: needsSsl ? { rejectUnauthorized: false } : false,
  });
}

async function applySchema(targetPool) {
  const schemaPath = path.resolve(process.cwd(), 'db', 'schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  await targetPool.query(schemaSql);
  console.log('[migrate-db] Target schema & indexes verified.');
}

async function getTableColumns(pool, tableName) {
  const res = await pool.query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`,
    [tableName]
  );
  return new Set(res.rows.map((r) => r.column_name));
}

async function tableExists(pool, tableName) {
  const res = await pool.query(
    `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1) AS ok`,
    [tableName]
  );
  return Boolean(res.rows[0]?.ok);
}

async function migrateDesigns(sourcePool, targetPool) {
  if (!(await tableExists(sourcePool, 'designs'))) return { source: 0, target: 0 };
  const cols = await getTableColumns(sourcePool, 'designs');
  const { rows } = await sourcePool.query('SELECT * FROM designs ORDER BY created_at ASC');

  for (const row of rows) {
    const designCode =
      cols.has('design_code') && row.design_code
        ? row.design_code
        : `SB-${String(row.id).replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()}`;
    const thumbnail = cols.has('thumbnail') ? row.thumbnail || '' : '';

    await targetPool.query(
      `INSERT INTO designs (id, title, category, image, thumbnail, description, price, featured, published, design_code, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO NOTHING`,
      [
        row.id,
        row.title,
        row.category,
        row.image,
        thumbnail,
        row.description || '',
        row.price || '',
        Boolean(row.featured),
        row.published === undefined ? true : Boolean(row.published),
        designCode,
        row.created_at || new Date(),
      ]
    );
  }

  const targetCount = await targetPool.query('SELECT COUNT(*)::int AS c FROM designs');
  return { source: rows.length, target: targetCount.rows[0].c };
}

async function migrateCategories(sourcePool, targetPool) {
  if (!(await tableExists(sourcePool, 'categories'))) return { source: 0, target: 0 };
  const { rows } = await sourcePool.query('SELECT * FROM categories ORDER BY sort_order ASC, created_at ASC');

  for (const row of rows) {
    await targetPool.query(
      `INSERT INTO categories (id, name, slug, cover_image, icon_key, sort_order, visible, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO NOTHING`,
      [
        row.id,
        row.name,
        row.slug,
        row.cover_image || '',
        row.icon_key || 'maggam',
        row.sort_order ?? 0,
        row.visible === undefined ? true : Boolean(row.visible),
        row.created_at || new Date(),
      ]
    );
  }

  const targetCount = await targetPool.query('SELECT COUNT(*)::int AS c FROM categories');
  return { source: rows.length, target: targetCount.rows[0].c };
}

async function migrateBanners(sourcePool, targetPool) {
  if (!(await tableExists(sourcePool, 'banners'))) return { source: 0, target: 0 };
  const { rows } = await sourcePool.query('SELECT * FROM banners ORDER BY sort_order ASC, created_at ASC');

  for (const row of rows) {
    await targetPool.query(
      `INSERT INTO banners (id, eyebrow, title_gold, title_ivory, telugu_text, cta_text, image, sort_order, active, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO NOTHING`,
      [
        row.id,
        row.eyebrow || '',
        row.title_gold,
        row.title_ivory || '',
        row.telugu_text || '',
        row.cta_text || '',
        row.image,
        row.sort_order ?? 0,
        row.active === undefined ? true : Boolean(row.active),
        row.created_at || new Date(),
      ]
    );
  }

  const targetCount = await targetPool.query('SELECT COUNT(*)::int AS c FROM banners');
  return { source: rows.length, target: targetCount.rows[0].c };
}

async function migrateSettings(sourcePool, targetPool) {
  if (!(await tableExists(sourcePool, 'site_settings'))) return { source: 0, target: 0 };
  const { rows } = await sourcePool.query('SELECT * FROM site_settings');

  for (const row of rows) {
    await targetPool.query(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
      [row.key, row.value || '', row.updated_at || new Date()]
    );
  }

  const targetCount = await targetPool.query('SELECT COUNT(*)::int AS c FROM site_settings');
  return { source: rows.length, target: targetCount.rows[0].c };
}

async function main() {
  const targetPool = makePool(TARGET_URL, false);
  let sourcePool = null;

  try {
    await applySchema(targetPool);

    if (!SOURCE_URL) {
      console.log('[migrate-db] SOURCE_DATABASE_URL not set; schema-only migration complete.');
      return;
    }

    sourcePool = makePool(SOURCE_URL, true);
    const results = {
      designs: await migrateDesigns(sourcePool, targetPool),
      categories: await migrateCategories(sourcePool, targetPool),
      banners: await migrateBanners(sourcePool, targetPool),
      site_settings: await migrateSettings(sourcePool, targetPool),
    };

    console.log('\n[migrate-db] Record count verification:');
    console.table(results);
  } finally {
    await targetPool.end();
    if (sourcePool) await sourcePool.end();
  }
}

main().catch((err) => {
  console.error('[migrate-db] Failed:', err);
  process.exit(1);
});
