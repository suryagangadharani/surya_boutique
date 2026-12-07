import { randomUUID } from 'node:crypto';
import { admin, verifySameOrigin } from '../../../lib/auth';
import { init, hasDatabase } from '../../../lib/db';
import {
  checkStorageHealth,
  safeDeleteLocalImage,
  saveUploadedFile,
} from '../../../lib/storage';
import { DEFAULT_SETTINGS, toSlug } from '../../../lib/defaults';

export const dynamic = 'force-dynamic';

const denied = () => Response.json({ error: 'Unauthorized' }, { status: 401 });
const badOrigin = () => Response.json({ error: 'Forbidden origin' }, { status: 403 });
const noDb = () => Response.json({ error: 'Database not configured (DATABASE_URL missing)' }, { status: 503 });

export async function GET() {
  if (!(await admin())) return denied();
  if (!hasDatabase()) return noDb();

  try {
    const sql = await init();
    const [designs, categories, banners, settingsRows, storageHealth] = await Promise.all([
      sql`SELECT * FROM designs ORDER BY created_at DESC`,
      sql`SELECT * FROM categories ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT * FROM banners ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT key, value FROM site_settings`,
      checkStorageHealth(),
    ]);

    const settings = { ...DEFAULT_SETTINGS };
    for (const row of settingsRows) {
      settings[row.key] = row.value;
    }

    const countByCategory = {};
    for (const d of designs) {
      const key = String(d.category || '').trim();
      countByCategory[key] = (countByCategory[key] || 0) + 1;
    }

    const stats = {
      totalDesigns: designs.length,
      maggamCount: countByCategory['Maggam Designs'] || 0,
      computerCount: countByCategory['Computer Designs'] || 0,
      dressesCount: countByCategory['Dresses'] || 0,
      blousesCount: countByCategory['Blouses'] || 0,
      publishedCount: designs.filter((d) => d.published).length,
      hiddenCount: designs.filter((d) => !d.published).length,
      featuredCount: designs.filter((d) => d.featured).length,
      totalCategories: categories.length,
    };

    return Response.json({
      designs,
      categories: categories.map((c) => ({
        ...c,
        design_count: countByCategory[c.name] || 0,
      })),
      banners,
      settings,
      stats,
      storageConfigured: storageHealth.ok,
    });
  } catch (err) {
    return Response.json(
      { error: err?.message || 'Failed to load admin dashboard data' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const form = await request.formData();
    const file = form.get('image');
    const title = String(form.get('title') || '').trim();
    const category = String(form.get('category') || '').trim();
    const description = String(form.get('description') || '').trim();
    const price = String(form.get('price') || '').trim();
    const featured = form.get('featured') === 'on' || form.get('featured') === 'true';
    const publishedRaw = form.get('published');
    const published = publishedRaw === null ? true : publishedRaw === 'on' || publishedRaw === 'true';

    if (!title || !category || !file || typeof file === 'string') {
      return Response.json(
        { error: 'Valid image file, design title, and category are required.' },
        { status: 400 }
      );
    }

    const id = randomUUID();
    const designCode = `SB-${id.slice(0, 8).toUpperCase()}`;
    const sql = await init();
    const saved = await saveUploadedFile(file, {
      folder: 'designs',
      id,
      generateThumb: true,
    });

    try {
      const slug = toSlug(category);
      const existingCat = await sql`
        SELECT id FROM categories WHERE lower(name) = lower(${category}) OR slug = ${slug} LIMIT 1
      `;
      if (!existingCat.length) {
        await sql`
          INSERT INTO categories (id, name, slug, cover_image, icon_key, sort_order, visible)
          VALUES (${`cat-${randomUUID().slice(0, 8)}`}, ${category}, ${slug}, ${saved.imageUrl}, ${'maggam'}, ${20}, ${true})
          ON CONFLICT DO NOTHING
        `;
      }

      const rows = await sql`
        INSERT INTO designs (id, title, category, image, thumbnail, description, price, featured, published, design_code)
        VALUES (${id}, ${title}, ${category}, ${saved.imageUrl}, ${saved.thumbnailUrl}, ${description}, ${price}, ${featured}, ${published}, ${designCode})
        RETURNING *
      `;
      return Response.json({ ok: true, design: rows[0] });
    } catch (err) {
      await safeDeleteLocalImage(saved.imageUrl);
      throw err;
    }
  } catch (err) {
    const status = /Invalid|Unsupported|size|required/i.test(err?.message || '') ? 400 : 500;
    return Response.json(
      { error: err?.message || 'Upload failed. Check storage configuration.' },
      { status }
    );
  }
}

export async function PATCH(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const sql = await init();
    const contentType = request.headers.get('content-type') || '';
    let id,
      title,
      category,
      description,
      price,
      featured,
      published,
      newImageUrl = null,
      newThumbUrl = null,
      oldImageUrl = null;

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      id = String(form.get('id') || '').trim();
      title = String(form.get('title') || '').trim();
      category = String(form.get('category') || '').trim();
      description = String(form.get('description') || '').trim();
      price = String(form.get('price') || '').trim();
      featured = form.get('featured') === 'true' || form.get('featured') === 'on';
      published = form.get('published') === 'true' || form.get('published') === 'on';

      const file = form.get('image');
      if (file && typeof file !== 'string' && file.size > 0) {
        const current = await sql`SELECT image FROM designs WHERE id = ${id} LIMIT 1`;
        oldImageUrl = current[0]?.image || null;
        const saved = await saveUploadedFile(file, {
          folder: 'designs',
          id: `${id}-${Date.now()}`,
          generateThumb: true,
        });
        newImageUrl = saved.imageUrl;
        newThumbUrl = saved.thumbnailUrl;
      }
    } else {
      const d = await request.json();
      id = String(d.id || '').trim();
      title = String(d.title || '').trim();
      category = String(d.category || '').trim();
      description = String(d.description || '').trim();
      price = String(d.price || '').trim();
      featured = Boolean(d.featured);
      published = d.published === undefined ? true : Boolean(d.published);
    }

    if (!id || !title || !category) {
      return Response.json({ error: 'Design id, title, and category are required.' }, { status: 400 });
    }

    const updated = newImageUrl
      ? await sql`
          UPDATE designs
          SET title = ${title}, category = ${category}, description = ${description}, price = ${price}, featured = ${featured}, published = ${published}, image = ${newImageUrl}, thumbnail = ${newThumbUrl || ''}
          WHERE id = ${id}
          RETURNING *
        `
      : await sql`
          UPDATE designs
          SET title = ${title}, category = ${category}, description = ${description}, price = ${price}, featured = ${featured}, published = ${published}
          WHERE id = ${id}
          RETURNING *
        `;

    if (newImageUrl && oldImageUrl && oldImageUrl !== newImageUrl) {
      await safeDeleteLocalImage(oldImageUrl);
    }

    return Response.json({ ok: true, design: updated[0] || null });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to update design' }, { status: 500 });
  }
}

export async function DELETE(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const { id } = await request.json();
    if (!id) {
      return Response.json({ error: 'Design id is required' }, { status: 400 });
    }
    const sql = await init();
    const rows = await sql`DELETE FROM designs WHERE id = ${id} RETURNING image`;
    if (rows.length) {
      await safeDeleteLocalImage(rows[0].image);
    }
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to delete design' }, { status: 500 });
  }
}
