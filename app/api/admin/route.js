import { randomUUID } from 'node:crypto';
import { admin, verifySameOrigin } from '../../../lib/auth';
import {
  allocateNextDesignCode,
  attachCoverAndCounts,
  getMaxImagesPerDesign,
  hasDatabase,
  init,
  withTransaction,
} from '../../../lib/db';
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
    const [rawDesigns, categories, banners, settingsRows, storageHealth] = await Promise.all([
      sql`SELECT * FROM designs ORDER BY created_at DESC`,
      sql`SELECT * FROM categories ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT * FROM banners ORDER BY sort_order ASC, created_at ASC`,
      sql`SELECT key, value FROM site_settings`,
      checkStorageHealth(),
    ]);

    const designs = await attachCoverAndCounts(sql, rawDesigns);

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
      maxImagesPerDesign: getMaxImagesPerDesign(),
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

  const savedFiles = [];

  try {
    const form = await request.formData();
    const multiFiles = form
      .getAll('images')
      .filter((f) => f && typeof f !== 'string' && f.size > 0);
    const singleFile = form.get('image');
    const files = multiFiles.length
      ? multiFiles
      : singleFile && typeof singleFile !== 'string' && singleFile.size > 0
      ? [singleFile]
      : [];

    const title = String(form.get('title') || '').trim();
    const titleTe = String(form.get('title_te') || '').trim();
    const category = String(form.get('category') || '').trim();
    const description = String(form.get('description') || '').trim();
    const descriptionTe = String(form.get('description_te') || '').trim();
    const price = String(form.get('price') || '').trim();
    const featured = form.get('featured') === 'on' || form.get('featured') === 'true';
    const publishedRaw = form.get('published');
    const published = publishedRaw === null ? true : publishedRaw === 'on' || publishedRaw === 'true';
    const maxAllowed = getMaxImagesPerDesign();

    if (!title || !category) {
      return Response.json(
        { error: 'Design title and category are required.' },
        { status: 400 }
      );
    }

    if (files.length === 0) {
      return Response.json(
        { error: 'At least one photograph is required before saving or publishing a design.' },
        { status: 400 }
      );
    }

    if (files.length > maxAllowed) {
      return Response.json(
        { error: `Maximum ${maxAllowed} photographs allowed per design.` },
        { status: 400 }
      );
    }

    const coverIndexRaw = Number(form.get('coverIndex') ?? 0);
    const coverIndex =
      Number.isInteger(coverIndexRaw) && coverIndexRaw >= 0 && coverIndexRaw < files.length
        ? coverIndexRaw
        : 0;

    const id = randomUUID();
    const sql = await init();

    for (let i = 0; i < files.length; i += 1) {
      const imgId = randomUUID();
      const saved = await saveUploadedFile(files[i], {
        folder: 'designs',
        id: `${id.slice(0, 8)}-${imgId.slice(0, 8)}`,
        generateThumb: true,
      });
      savedFiles.push({ imgId, ...saved, order: i, isCover: i === coverIndex });
    }

    const coverFile = savedFiles[coverIndex] || savedFiles[0];

    const created = await withTransaction(async (tx) => {
      const designCode = await allocateNextDesignCode(tx, category);

      const designRows = await tx`
        INSERT INTO designs (id, title, title_te, category, image, thumbnail, description, description_te, price, featured, published, design_code)
        VALUES (${id}, ${title}, ${titleTe}, ${category}, ${coverFile.imageUrl}, ${coverFile.thumbnailUrl}, ${description}, ${descriptionTe}, ${price}, ${featured}, ${published}, ${designCode})
        RETURNING *
      `;

      const insertedImages = [];
      for (const sf of savedFiles) {
        const imgRows = await tx`
          INSERT INTO design_images (id, design_id, image_url, thumbnail_url, is_cover, display_order)
          VALUES (${sf.imgId}, ${id}, ${sf.imageUrl}, ${sf.thumbnailUrl}, ${sf.isCover}, ${sf.order})
          RETURNING *
        `;
        insertedImages.push(imgRows[0]);
      }

      return { ...designRows[0], images: insertedImages, image_count: insertedImages.length };
    });

    return Response.json({ ok: true, design: created });
  } catch (err) {
    for (const sf of savedFiles) {
      await safeDeleteLocalImage(sf.imageUrl);
    }
    const status = /Invalid|Unsupported|size|required|Maximum/i.test(err?.message || '') ? 400 : 500;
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
      titleTe,
      category,
      description,
      descriptionTe,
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
      titleTe = String(form.get('title_te') || '').trim();
      category = String(form.get('category') || '').trim();
      description = String(form.get('description') || '').trim();
      descriptionTe = String(form.get('description_te') || '').trim();
      price = String(form.get('price') || '').trim();
      featured = form.get('featured') === 'true' || form.get('featured') === 'on';
      published = form.get('published') === 'true' || form.get('published') === 'on';

      const file = form.get('image');
      if (file && typeof file !== 'string' && file.size > 0) {
        const current = await sql`SELECT image FROM designs WHERE id = ${id} LIMIT 1`;
        oldImageUrl = current[0]?.image || null;
        const saved = await saveUploadedFile(file, {
          folder: 'designs',
          id: `${id.slice(0, 8)}-${Date.now()}`,
          generateThumb: true,
        });
        newImageUrl = saved.imageUrl;
        newThumbUrl = saved.thumbnailUrl;
      }
    } else {
      const d = await request.json();
      id = String(d.id || '').trim();
      title = String(d.title || '').trim();
      titleTe = String(d.title_te || '').trim();
      category = String(d.category || '').trim();
      description = String(d.description || '').trim();
      descriptionTe = String(d.description_te || '').trim();
      price = String(d.price || '').trim();
      featured = Boolean(d.featured);
      published = d.published === undefined ? true : Boolean(d.published);
    }

    if (!id || !title || !category) {
      return Response.json({ error: 'Design id, title, and category are required.' }, { status: 400 });
    }

    if (published) {
      const imgCount = await sql`SELECT COUNT(*)::int AS c FROM design_images WHERE design_id = ${id}`;
      if ((imgCount[0]?.c ?? 0) === 0 && !newImageUrl) {
        return Response.json(
          { error: 'At least one photograph is required before publishing a design.' },
          { status: 400 }
        );
      }
    }

    // Note: design_code is intentionally immutable on edit
    const updated = await withTransaction(async (tx) => {
      const rows = newImageUrl
        ? await tx`
            UPDATE designs
            SET title = ${title}, title_te = ${titleTe}, category = ${category}, description = ${description}, description_te = ${descriptionTe}, price = ${price}, featured = ${featured}, published = ${published}, image = ${newImageUrl}, thumbnail = ${newThumbUrl || ''}
            WHERE id = ${id}
            RETURNING *
          `
        : await tx`
            UPDATE designs
            SET title = ${title}, title_te = ${titleTe}, category = ${category}, description = ${description}, description_te = ${descriptionTe}, price = ${price}, featured = ${featured}, published = ${published}
            WHERE id = ${id}
            RETURNING *
          `;

      if (newImageUrl) {
        const coverRows = await tx`
          SELECT id FROM design_images WHERE design_id = ${id} AND is_cover = true LIMIT 1
        `;
        if (coverRows.length) {
          await tx`
            UPDATE design_images
            SET image_url = ${newImageUrl}, thumbnail_url = ${newThumbUrl || ''}
            WHERE id = ${coverRows[0].id}
          `;
        } else {
          await tx`
            INSERT INTO design_images (id, design_id, image_url, thumbnail_url, is_cover, display_order)
            VALUES (${`img-${randomUUID().slice(0, 12)}`}, ${id}, ${newImageUrl}, ${newThumbUrl || ''}, ${true}, ${0})
          `;
        }
      }

      return rows[0] || null;
    });

    if (newImageUrl && oldImageUrl && oldImageUrl !== newImageUrl) {
      await safeDeleteLocalImage(oldImageUrl);
    }

    const [hydrated] = updated ? await attachCoverAndCounts(sql, [updated]) : [null];
    return Response.json({ ok: true, design: hydrated });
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
    const imgRows = await sql`SELECT image_url FROM design_images WHERE design_id = ${id}`;
    const rows = await sql`DELETE FROM designs WHERE id = ${id} RETURNING image`;

    const toDelete = new Set(imgRows.map((r) => r.image_url));
    if (rows[0]?.image) toDelete.add(rows[0].image);
    for (const url of toDelete) {
      await safeDeleteLocalImage(url);
    }
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to delete design' }, { status: 500 });
  }
}
