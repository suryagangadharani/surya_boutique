-- Surya Boutique Self-Hosted PostgreSQL Schema (Non-destructive & Idempotent)

CREATE TABLE IF NOT EXISTS schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz DEFAULT now()
);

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
);

ALTER TABLE designs ADD COLUMN IF NOT EXISTS design_code text DEFAULT '';
ALTER TABLE designs ADD COLUMN IF NOT EXISTS thumbnail text DEFAULT '';

CREATE TABLE IF NOT EXISTS design_images (
  id text PRIMARY KEY,
  design_id text NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  thumbnail_url text DEFAULT '',
  is_cover boolean DEFAULT false,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id text PRIMARY KEY,
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  cover_image text DEFAULT '',
  icon_key text DEFAULT 'maggam',
  sort_order integer DEFAULT 0,
  visible boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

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
);

CREATE TABLE IF NOT EXISTS site_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

-- Indexes for fast public & admin queries with minimal VPS CPU/RAM usage
CREATE INDEX IF NOT EXISTS idx_designs_pub_feat_created
  ON designs (published, featured DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_designs_category
  ON designs (category);

CREATE INDEX IF NOT EXISTS idx_design_images_design_order
  ON design_images (design_id, is_cover DESC, display_order ASC, created_at ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_design_images_single_cover
  ON design_images (design_id)
  WHERE is_cover = true;

CREATE INDEX IF NOT EXISTS idx_categories_visible_order
  ON categories (visible, sort_order ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_banners_active_order
  ON banners (active, sort_order ASC, created_at ASC);

INSERT INTO schema_migrations (version)
VALUES ('20261207_vps_postgres_v1')
ON CONFLICT (version) DO NOTHING;

INSERT INTO schema_migrations (version)
VALUES ('20261207_multi_image_gallery_v2')
ON CONFLICT (version) DO NOTHING;
