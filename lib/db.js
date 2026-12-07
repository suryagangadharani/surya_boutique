import pg from 'pg';
import { randomUUID } from 'node:crypto';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  toSlug,
} from './defaults';

const { Pool } = pg;

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

function resolveSslConfig() {
  const url = process.env.DATABASE_URL || '';
  const sslFlag = (process.env.DATABASE_SSL || '').toLowerCase();
  if (sslFlag === 'false' || sslFlag === 'disable') return false;
  if (sslFlag === 'true' || sslFlag === 'require' || /sslmode=require/i.test(url)) {
    return {
      rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false',
    };
  }
  return false;
}

export function getPool() {
  if (!hasDatabase()) {
    throw new Error('Database not configured');
  }
  if (!globalThis.__sbPgPool) {
    globalThis.__sbPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.PG_POOL_MAX || 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      ssl: resolveSslConfig(),
    });
  }
  return globalThis.__sbPgPool;
}

export function createSql(queryable) {
  return async function sql(strings, ...values) {
    let text = '';
    for (let i = 0; i < strings.length; i += 1) {
      text += strings[i];
      if (i < values.length) {
        text += `$${i + 1}`;
      }
    }
    const result = await queryable.query(text, values);
    return result.rows;
  };
}

export function db() {
  return createSql(getPool());
}

export async function pingDatabase() {
  if (!hasDatabase()) {
    return { ok: false, reason: 'not_configured' };
  }
  try {
    await getPool().query('SELECT 1');
    return { ok: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

let initPromise = null;

export async function runMigrations() {
  const sql = db();

  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      applied_at timestamptz DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS designs (
      id text PRIMARY KEY,
      title text NOT NULL,
      category text NOT NULL,
      image text NOT NULL,
      thumbnail text DEFAULT '',
      description text DEFAULT '',
      price text DEFAULT '',
      featured boolean DEFAULT false,
      published boolean DEFAULT true,
      design_code text DEFAULT '',
      created_at timestamptz DEFAULT now()
    )
  `;

  await sql`ALTER TABLE designs ADD COLUMN IF NOT EXISTS design_code text DEFAULT ''`;
  await sql`ALTER TABLE designs ADD COLUMN IF NOT EXISTS thumbnail text DEFAULT ''`;

  await sql`
    CREATE TABLE IF NOT EXISTS categories (
      id text PRIMARY KEY,
      name text UNIQUE NOT NULL,
      slug text UNIQUE NOT NULL,
      cover_image text DEFAULT '',
      icon_key text DEFAULT 'maggam',
      sort_order integer DEFAULT 0,
      visible boolean DEFAULT true,
      created_at timestamptz DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS banners (
      id text PRIMARY KEY,
      eyebrow text DEFAULT '',
      title_gold text NOT NULL,
      title_ivory text DEFAULT '',
      telugu_text text DEFAULT '',
      cta_text text DEFAULT '',
      image text NOT NULL,
      sort_order integer DEFAULT 0,
      active boolean DEFAULT true,
      created_at timestamptz DEFAULT now()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      key text PRIMARY KEY,
      value text NOT NULL DEFAULT '',
      updated_at timestamptz DEFAULT now()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_designs_pub_feat_created ON designs (published, featured DESC, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_designs_category ON designs (category)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_categories_visible_order ON categories (visible, sort_order ASC, created_at ASC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_banners_active_order ON banners (active, sort_order ASC, created_at ASC)`;

  for (const cat of DEFAULT_CATEGORIES) {
    await sql`
      INSERT INTO categories (id, name, slug, cover_image, icon_key, sort_order, visible)
      VALUES (${cat.id}, ${cat.name}, ${cat.slug}, ${cat.cover_image}, ${cat.icon_key}, ${cat.sort_order}, ${cat.visible})
      ON CONFLICT (slug) DO NOTHING
    `;
  }

  // Auto-sync any custom categories already present in designs rows
  const existingCats = await sql`
    SELECT DISTINCT category FROM designs WHERE category IS NOT NULL AND category <> ''
  `;
  let nextOrder = 10;
  for (const row of existingCats) {
    const catName = String(row.category).trim();
    if (!catName) continue;
    const slug = toSlug(catName);
    const byNameOrSlug = await sql`
      SELECT id FROM categories WHERE lower(name) = lower(${catName}) OR slug = ${slug} LIMIT 1
    `;
    if (!byNameOrSlug.length) {
      await sql`
        INSERT INTO categories (id, name, slug, cover_image, icon_key, sort_order, visible)
        VALUES (${`cat-${randomUUID().slice(0, 8)}`}, ${catName}, ${slug}, ${'/images/cat-maggam.jpg'}, ${'maggam'}, ${nextOrder++}, ${true})
        ON CONFLICT DO NOTHING
      `;
    }
  }

  const bannerCount = await sql`SELECT COUNT(*)::int AS count FROM banners`;
  if ((bannerCount[0]?.count ?? 0) === 0) {
    for (const banner of DEFAULT_BANNERS) {
      await sql`
        INSERT INTO banners (id, eyebrow, title_gold, title_ivory, telugu_text, cta_text, image, sort_order, active)
        VALUES (${banner.id}, ${banner.eyebrow}, ${banner.title_gold}, ${banner.title_ivory}, ${banner.telugu_text}, ${banner.cta_text}, ${banner.image}, ${banner.sort_order}, ${banner.active})
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await sql`
      INSERT INTO site_settings (key, value)
      VALUES (${key}, ${String(value)})
      ON CONFLICT (key) DO NOTHING
    `;
  }

  await sql`
    INSERT INTO schema_migrations (version)
    VALUES ('20261207_vps_postgres_v1')
    ON CONFLICT (version) DO NOTHING
  `;

  return sql;
}

export async function init() {
  if (!hasDatabase()) {
    throw new Error('Database not configured or unavailable');
  }
  if (!initPromise) {
    initPromise = runMigrations().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
  return db();
}

export async function getPublicSiteData() {
  if (!hasDatabase()) {
    return {
      configured: false,
      designs: [],
      categories: DEFAULT_CATEGORIES,
      banners: DEFAULT_BANNERS,
      settings: { ...DEFAULT_SETTINGS },
    };
  }

  try {
    const sql = await init();
    const [designs, categories, banners, settingsRows] = await Promise.all([
      sql`SELECT * FROM designs WHERE published = true ORDER BY featured DESC, created_at DESC`,
      sql`SELECT * FROM categories WHERE visible = true ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT * FROM banners WHERE active = true ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT key, value FROM site_settings`,
    ]);

    const settings = { ...DEFAULT_SETTINGS };
    for (const row of settingsRows) {
      settings[row.key] = row.value;
    }

    return {
      configured: true,
      designs,
      categories: categories.length ? categories : DEFAULT_CATEGORIES,
      banners: banners.length ? banners : DEFAULT_BANNERS,
      settings,
    };
  } catch {
    return {
      configured: false,
      designs: [],
      categories: DEFAULT_CATEGORIES,
      banners: DEFAULT_BANNERS,
      settings: { ...DEFAULT_SETTINGS },
    };
  }
}

export async function getCategoryPageData(slug) {
  const data = await getPublicSiteData();
  const normalized = toSlug(slug);
  const category =
    data.categories.find((c) => c.slug === normalized) ||
    DEFAULT_CATEGORIES.find((c) => c.slug === normalized) ||
    null;

  const designs = category
    ? data.designs.filter(
        (d) =>
          String(d.category || '').toLowerCase() === category.name.toLowerCase() ||
          toSlug(d.category) === normalized
      )
    : [];

  return {
    ...data,
    category,
    designs,
  };
}
