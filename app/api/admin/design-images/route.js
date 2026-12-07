import { randomUUID } from 'node:crypto';
import { admin, verifySameOrigin } from '../../../../lib/auth';
import {
  attachCoverAndCounts,
  getMaxImagesPerDesign,
  hasDatabase,
  init,
  withTransaction,
} from '../../../../lib/db';
import { safeDeleteLocalImage, saveUploadedFile } from '../../../../lib/storage';

export const dynamic = 'force-dynamic';

const denied = () => Response.json({ error: 'Unauthorized' }, { status: 401 });
const badOrigin = () => Response.json({ error: 'Forbidden origin' }, { status: 403 });
const noDb = () => Response.json({ error: 'Database not configured' }, { status: 503 });

async function fetchHydratedDesign(sql, designId) {
  const rows = await sql`SELECT * FROM designs WHERE id = ${designId} LIMIT 1`;
  if (!rows.length) return null;
  const [hydrated] = await attachCoverAndCounts(sql, rows);
  return hydrated;
}

export async function POST(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  const savedFiles = [];

  try {
    const form = await request.formData();
    const designId = String(form.get('designId') || '').trim();
    const makeCover = form.get('makeCover') === 'true';

    const multiFiles = form
      .getAll('images')
      .filter((f) => f && typeof f !== 'string' && f.size > 0);
    const singleFile = form.get('image');
    const files = multiFiles.length
      ? multiFiles
      : singleFile && typeof singleFile !== 'string' && singleFile.size > 0
      ? [singleFile]
      : [];

    if (!designId || !files.length) {
      return Response.json(
        { error: 'designId and at least one image file are required.' },
        { status: 400 }
      );
    }

    const sql = await init();
    const existingDesign = await sql`SELECT id FROM designs WHERE id = ${designId} LIMIT 1`;
    if (!existingDesign.length) {
      return Response.json({ error: 'Design not found.' }, { status: 404 });
    }

    const statsRows = await sql`
      SELECT COUNT(*)::int AS count, COALESCE(MAX(display_order), -1)::int AS max_order
      FROM design_images
      WHERE design_id = ${designId}
    `;
    const currentCount = statsRows[0]?.count ?? 0;
    const maxAllowed = getMaxImagesPerDesign();

    if (currentCount + files.length > maxAllowed) {
      return Response.json(
        { error: `Maximum ${maxAllowed} photographs allowed per design (currently ${currentCount}).` },
        { status: 400 }
      );
    }

    let nextOrder = (statsRows[0]?.max_order ?? -1) + 1;
    for (let i = 0; i < files.length; i += 1) {
      const imgId = randomUUID();
      const saved = await saveUploadedFile(files[i], {
        folder: 'designs',
        id: `${designId.slice(0, 8)}-${imgId.slice(0, 8)}`,
        generateThumb: true,
      });
      savedFiles.push({ imgId, ...saved, order: nextOrder++ });
    }

    await withTransaction(async (tx) => {
      const shouldBeCover = (idx) =>
        (currentCount === 0 && idx === 0) || (makeCover && idx === 0);

      if (makeCover) {
        await tx`UPDATE design_images SET is_cover = false WHERE design_id = ${designId}`;
      }

      for (let i = 0; i < savedFiles.length; i += 1) {
        const sf = savedFiles[i];
        const isCover = shouldBeCover(i);
        await tx`
          INSERT INTO design_images (id, design_id, image_url, thumbnail_url, is_cover, display_order)
          VALUES (${sf.imgId}, ${designId}, ${sf.imageUrl}, ${sf.thumbnailUrl}, ${isCover}, ${sf.order})
        `;
        if (isCover) {
          await tx`
            UPDATE designs SET image = ${sf.imageUrl}, thumbnail = ${sf.thumbnailUrl} WHERE id = ${designId}
          `;
        }
      }
    });

    const design = await fetchHydratedDesign(sql, designId);
    return Response.json({ ok: true, design, addedImages: savedFiles });
  } catch (err) {
    for (const sf of savedFiles) {
      await safeDeleteLocalImage(sf.imageUrl);
    }
    const status = /Invalid|Unsupported|size|Maximum|required/i.test(err?.message || '') ? 400 : 500;
    return Response.json({ error: err?.message || 'Failed to upload design images' }, { status });
  }
}

export async function PATCH(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const sql = await init();
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const designId = String(form.get('designId') || '').trim();
      const imageId = String(form.get('imageId') || '').trim();
      const file = form.get('image');

      if (!designId || !imageId || !file || typeof file === 'string' || file.size === 0) {
        return Response.json(
          { error: 'designId, imageId, and replacement image file are required.' },
          { status: 400 }
        );
      }

      const existing = await sql`
        SELECT * FROM design_images WHERE id = ${imageId} AND design_id = ${designId} LIMIT 1
      `;
      if (!existing.length) {
        return Response.json({ error: 'Design photograph not found.' }, { status: 404 });
      }
      const oldUrl = existing[0].image_url;

      const saved = await saveUploadedFile(file, {
        folder: 'designs',
        id: `${designId.slice(0, 8)}-${Date.now()}`,
        generateThumb: true,
      });

      try {
        await withTransaction(async (tx) => {
          await tx`
            UPDATE design_images
            SET image_url = ${saved.imageUrl}, thumbnail_url = ${saved.thumbnailUrl}
            WHERE id = ${imageId} AND design_id = ${designId}
          `;
          if (existing[0].is_cover) {
            await tx`
              UPDATE designs SET image = ${saved.imageUrl}, thumbnail = ${saved.thumbnailUrl} WHERE id = ${designId}
            `;
          }
        });
      } catch (err) {
        await safeDeleteLocalImage(saved.imageUrl);
        throw err;
      }

      if (oldUrl && oldUrl !== saved.imageUrl) {
        await safeDeleteLocalImage(oldUrl);
      }

      const design = await fetchHydratedDesign(sql, designId);
      return Response.json({ ok: true, design });
    }

    const body = await request.json();
    const action = String(body.action || '');
    const designId = String(body.designId || '').trim();

    if (!designId) {
      return Response.json({ error: 'designId is required.' }, { status: 400 });
    }

    if (action === 'set_cover') {
      const imageId = String(body.imageId || '').trim();
      if (!imageId) return Response.json({ error: 'imageId is required.' }, { status: 400 });

      await withTransaction(async (tx) => {
        const target = await tx`
          SELECT * FROM design_images WHERE id = ${imageId} AND design_id = ${designId} LIMIT 1
        `;
        if (!target.length) throw new Error('Image not found for this design');

        await tx`UPDATE design_images SET is_cover = false WHERE design_id = ${designId}`;
        await tx`UPDATE design_images SET is_cover = true WHERE id = ${imageId} AND design_id = ${designId}`;
        await tx`
          UPDATE designs
          SET image = ${target[0].image_url}, thumbnail = ${target[0].thumbnail_url || ''}
          WHERE id = ${designId}
        `;
      });

      const design = await fetchHydratedDesign(sql, designId);
      return Response.json({ ok: true, design });
    }

    if (action === 'reorder' && Array.isArray(body.orderedIds)) {
      await withTransaction(async (tx) => {
        for (let i = 0; i < body.orderedIds.length; i += 1) {
          await tx`
            UPDATE design_images
            SET display_order = ${i}
            WHERE id = ${body.orderedIds[i]} AND design_id = ${designId}
          `;
        }
      });

      const design = await fetchHydratedDesign(sql, designId);
      return Response.json({ ok: true, design });
    }

    return Response.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to update design images' }, { status: 500 });
  }
}

export async function DELETE(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const { designId, imageId } = await request.json();
    if (!designId || !imageId) {
      return Response.json({ error: 'designId and imageId are required.' }, { status: 400 });
    }

    const sql = await init();
    const allImgs = await sql`
      SELECT * FROM design_images WHERE design_id = ${designId} ORDER BY display_order ASC, created_at ASC
    `;
    if (allImgs.length <= 1) {
      return Response.json(
        { error: 'At least one photograph must remain on a design. Replace it instead of deleting the last photo.' },
        { status: 400 }
      );
    }

    const target = allImgs.find((i) => i.id === imageId);
    if (!target) {
      return Response.json({ error: 'Photograph not found.' }, { status: 404 });
    }

    await withTransaction(async (tx) => {
      await tx`DELETE FROM design_images WHERE id = ${imageId} AND design_id = ${designId}`;

      if (target.is_cover) {
        const nextCover = allImgs.find((i) => i.id !== imageId);
        if (nextCover) {
          await tx`UPDATE design_images SET is_cover = true WHERE id = ${nextCover.id}`;
          await tx`
            UPDATE designs
            SET image = ${nextCover.image_url}, thumbnail = ${nextCover.thumbnail_url || ''}
            WHERE id = ${designId}
          `;
        }
      }
    });

    await safeDeleteLocalImage(target.image_url);

    const design = await fetchHydratedDesign(sql, designId);
    return Response.json({ ok: true, design });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to delete photograph' }, { status: 500 });
  }
}
