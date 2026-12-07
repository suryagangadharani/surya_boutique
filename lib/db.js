import pg from 'pg';
import { randomUUID } from 'node:crypto';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  formatDesignCode,
  toSlug,
} from './defaults';

const { Pool } = pg;

export function hasDatabase() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

export function getMaxImagesPerDesign() {
  const n = Number(process.env.MAX_IMAGES_PER_DESIGN || 15);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 15;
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

export async function withTransaction(fn) {
  const client = await getPool().connect();
  const txSql = createSql(client);
  try {
    await client.query('BEGIN');
    const result = await fn(txSql, client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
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
    CREATE TABLE IF NOT EXISTS design_images (
      id text PRIMARY KEY,
      design_id text NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
      image_url text NOT NULL,
      thumbnail_url text DEFAULT '',
      is_cover boolean DEFAULT false,
      display_order integer DEFAULT 0,
      created_at timestamptz DEFAULT now()
    )
  `;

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
  await sql`CREATE INDEX IF NOT EXISTS idx_design_images_design_order ON design_images (design_id, is_cover DESC, display_order ASC, created_at ASC)`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_design_images_single_cover ON design_images (design_id) WHERE is_cover = true`;
  await sql`CREATE INDEX IF NOT EXISTS idx_categories_visible_order ON categories (visible, sort_order ASC, created_at ASC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_banners_active_order ON banners (active, sort_order ASC, created_at ASC)`;

  // Backfill missing design_code on legacy rows non-destructively
  const missingCodes = await sql`
    SELECT id FROM designs WHERE design_code IS NULL OR design_code = ''
  `;
  for (const row of missingCodes) {
    const code = formatDesignCode(row);
    await sql`UPDATE designs SET design_code = ${code} WHERE id = ${row.id}`;
  }

  // Migrate existing single-image designs into design_images without deleting or altering original files
  const legacyDesigns = await sql`
    SELECT d.id, d.image, d.thumbnail, d.created_at
    FROM designs d
    WHERE d.image IS NOT NULL AND d.image <> ''
      AND NOT EXISTS (
        SELECT 1 FROM design_images di WHERE di.design_id = d.id
      )
  `;
  for (const row of legacyDesigns) {
    await sql`
      INSERT INTO design_images (id, design_id, image_url, thumbnail_url, is_cover, display_order, created_at)
      VALUES (${`img-${randomUUID().slice(0, 12)}`}, ${row.id}, ${row.image}, ${row.thumbnail || ''}, ${true}, ${0}, ${row.created_at || new Date()})
      ON CONFLICT DO NOTHING
    `;
  }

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

  await sql`
    INSERT INTO schema_migrations (version)
    VALUES ('20261207_multi_image_gallery_v2')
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

export async function attachCoverAndCounts(sql, designs) {
  if (!designs || !designs.length) return [];
  const ids = designs.map((d) => d.id);
  const allImgs = await sql`
    SELECT * FROM design_images
    WHERE design_id = ANY(${ids})
    ORDER BY is_cover DESC, display_order ASC, created_at ASC
  `;

  const byDesign = new Map();
  for (const img of allImgs) {
    if (!byDesign.has(img.design_id)) byDesign.set(img.design_id, []);
    byDesign.get(img.design_id).push(img);
  }

  return designs.map((d) => {
    const imgs = byDesign.get(d.id) || [];
    const cover = imgs.find((i) => i.is_cover) || imgs[0] || null;
    const orderedImages = imgs.length
      ? [...imgs].sort((a, b) => Number(a.display_order) - Number(b.display_order))
      : d.image
      ? [
          {
            id: `legacy-${d.id}`,
            design_id: d.id,
            image_url: d.image,
            thumbnail_url: d.thumbnail || '',
            is_cover: true,
            display_order: 0,
          },
        ]
      : [];

    return {
      ...d,
      design_code: formatDesignCode(d),
      image: cover?.image_url || d.image,
      thumbnail: cover?.thumbnail_url || d.thumbnail || '',
      image_count: orderedImages.length,
      images: orderedImages,
    };
  });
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
    const [rawDesigns, categories, banners, settingsRows] = await Promise.all([
      sql`SELECT * FROM designs WHERE published = true ORDER BY featured DESC, created_at DESC`,
      sql`SELECT * FROM categories WHERE visible = true ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT * FROM banners WHERE active = true ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT key, value FROM site_settings`,
    ]);

    const designs = await attachCoverAndCounts(sql, rawDesigns);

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

export async function getDesignDetailsData(codeOrId) {
  const site = await getPublicSiteData();
  const target = decodeURIComponent(String(codeOrId || '')).trim();
  if (!target || !hasDatabase()) {
    return { ...site, design: null, relatedDesigns: [] };
  }

  try {
    const sql = await init();
    const rows = await sql`
      SELECT * FROM designs
      WHERE published = true
        AND (upper(design_code) = upper(${target}) OR id = ${target})
      LIMIT 1
    `;

    let found = rows[0] || null;
    if (!found) {
      // Fallback match by generated SB-<8-char> prefix if design_code wasn't stored
      const upper = target.toUpperCase();
      found =
        site.designs.find(
          (d) => formatDesignCode(d).toUpperCase() === upper || d.id === target
        ) || null;
    }

    if (!found) {
      return { ...site, design: null, relatedDesigns: [] };
    }

    const [hydrated] = await attachCoverAndCounts(sql, [found]);
    const relatedDesigns = site.designs
      .filter(
        (d) =>
          d.id !== hydrated.id &&
          String(d.category || '').toLowerCase() === String(hydrated.category || '').toLowerCase()
      )
      .slice(0, 8);

    return {
      ...site,
      design: hydrated,
      relatedDesigns,
    };
  } catch {
    return { ...site, design: null, relatedDesigns: [] };
  }
}
