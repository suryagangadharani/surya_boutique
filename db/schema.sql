-- Surya Boutique Self-Hosted PostgreSQL Schema (Non-destructive & Idempotent)

CREATE TABLE IF NOT EXISTS schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS designs (
  id text PRIMARY KEY,
  title text NOT NULL,
  title_te text DEFAULT '',
  category text NOT NULL,
  image text NOT NULL,
  thumbnail text DEFAULT '',
  description text DEFAULT '',
  description_te text DEFAULT '',
  price text DEFAULT '',
  featured boolean DEFAULT false,
  published boolean DEFAULT true,
  design_code text DEFAULT '',
  legacy_code text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE designs ADD COLUMN IF NOT EXISTS design_code text DEFAULT '';
ALTER TABLE designs ADD COLUMN IF NOT EXISTS legacy_code text DEFAULT '';
ALTER TABLE designs ADD COLUMN IF NOT EXISTS thumbnail text DEFAULT '';
ALTER TABLE designs ADD COLUMN IF NOT EXISTS title_te text DEFAULT '';
ALTER TABLE designs ADD COLUMN IF NOT EXISTS description_te text DEFAULT '';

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
  name_te text DEFAULT '',
  slug text UNIQUE NOT NULL,
  cover_image text DEFAULT '',
  icon_key text DEFAULT 'maggam',
  code_prefix text DEFAULT '',
  next_seq integer DEFAULT 1,
  sort_order integer DEFAULT 0,
  visible boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE categories ADD COLUMN IF NOT EXISTS name_te text DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS code_prefix text DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS next_seq integer DEFAULT 1;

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

-- Indexes for fast public & admin queries and uniqueness guarantees
CREATE INDEX IF NOT EXISTS idx_designs_pub_feat_created
  ON designs (published, featured DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_designs_category
  ON designs (category);

CREATE UNIQUE INDEX IF NOT EXISTS idx_designs_unique_code
  ON designs (upper(design_code))
  WHERE design_code IS NOT NULL AND design_code <> '';

CREATE INDEX IF NOT EXISTS idx_designs_legacy_code
  ON designs (upper(legacy_code))
  WHERE legacy_code IS NOT NULL AND legacy_code <> '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_unique_prefix
  ON categories (upper(code_prefix))
  WHERE code_prefix IS NOT NULL AND code_prefix <> '';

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

INSERT INTO schema_migrations (version)
VALUES ('20261207_sequential_codes_i18n_v3')
ON CONFLICT (version) DO NOTHING;
