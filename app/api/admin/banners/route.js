import { randomUUID } from 'node:crypto';
import { admin, verifySameOrigin } from '../../../../lib/auth';
import { init, hasDatabase } from '../../../../lib/db';
import { safeDeleteLocalImage, saveUploadedFile } from '../../../../lib/storage';

export const dynamic = 'force-dynamic';

const denied = () => Response.json({ error: 'Unauthorized' }, { status: 401 });
const badOrigin = () => Response.json({ error: 'Forbidden origin' }, { status: 403 });
const noDb = () => Response.json({ error: 'Database not configured' }, { status: 503 });

export async function POST(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const sql = await init();
    const contentType = request.headers.get('content-type') || '';
    let eyebrow = 'CUSTOM BLOUSE DESIGNS';
    let titleGold = 'Maggam Work';
    let titleIvory = 'Blouse Designs';
    let teluguText = 'మీకు నచ్చినట్లు మీ బ్లౌజ్ డిజైన్ చేయించుకోవచ్చు';
    let ctaText = 'ఇప్పుడే సంప్రదించండి';
    let active = true;
    let image = '/images/hero-maggam-1.jpg';

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      eyebrow = String(form.get('eyebrow') || '').trim();
      titleGold = String(form.get('title_gold') || '').trim();
      titleIvory = String(form.get('title_ivory') || '').trim();
      teluguText = String(form.get('telugu_text') || '').trim();
      ctaText = String(form.get('cta_text') || '').trim() || 'ఇప్పుడే సంప్రదించండి';
      active = form.get('active') !== 'false';
      const file = form.get('image');
      if (file && typeof file !== 'string' && file.size > 0) {
        const saved = await saveUploadedFile(file, {
          folder: 'banners',
          id: randomUUID().slice(0, 12),
        });
        image = saved.imageUrl;
      } else if (typeof form.get('image_url') === 'string' && form.get('image_url').trim()) {
        image = form.get('image_url').trim();
      }
    } else {
      const body = await request.json();
      eyebrow = String(body.eyebrow || '').trim();
      titleGold = String(body.title_gold || '').trim();
      titleIvory = String(body.title_ivory || '').trim();
      teluguText = String(body.telugu_text || '').trim();
      ctaText = String(body.cta_text || '').trim() || 'ఇప్పుడే సంప్రదించండి';
      active = body.active !== false;
      if (body.image) image = String(body.image).trim();
    }

    if (!titleGold) {
      return Response.json({ error: 'Banner heading is required.' }, { status: 400 });
    }

    const maxOrder = await sql`SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM banners`;
    const id = `banner-${randomUUID().slice(0, 8)}`;
    const rows = await sql`
      INSERT INTO banners (id, eyebrow, title_gold, title_ivory, telugu_text, cta_text, image, sort_order, active)
      VALUES (${id}, ${eyebrow}, ${titleGold}, ${titleIvory}, ${teluguText}, ${ctaText}, ${image}, ${(maxOrder[0]?.max_order ?? 0) + 1}, ${active})
      RETURNING *
    `;

    return Response.json({ ok: true, banner: rows[0] });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to create banner' }, { status: 500 });
  }
}

export async function PATCH(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const sql = await init();
    const contentType = request.headers.get('content-type') || '';

    if (!contentType.includes('multipart/form-data')) {
      const body = await request.json();
      if (body.action === 'reorder' && Array.isArray(body.orderedIds)) {
        for (let i = 0; i < body.orderedIds.length; i += 1) {
          await sql`UPDATE banners SET sort_order = ${i + 1} WHERE id = ${body.orderedIds[i]}`;
        }
        return Response.json({ ok: true });
      }

      const id = String(body.id || '').trim();
      if (!id) return Response.json({ error: 'Banner id required.' }, { status: 400 });
      const rows = await sql`SELECT * FROM banners WHERE id = ${id} LIMIT 1`;
      if (!rows.length) return Response.json({ error: 'Banner not found.' }, { status: 404 });
      const cur = rows[0];

      const updated = await sql`
        UPDATE banners
        SET eyebrow = ${String(body.eyebrow ?? cur.eyebrow)},
            title_gold = ${String(body.title_gold ?? cur.title_gold)},
            title_ivory = ${String(body.title_ivory ?? cur.title_ivory)},
            telugu_text = ${String(body.telugu_text ?? cur.telugu_text)},
            cta_text = ${String(body.cta_text ?? cur.cta_text)},
            image = ${String(body.image ?? cur.image)},
            active = ${body.active === undefined ? cur.active : Boolean(body.active)}
        WHERE id = ${id}
        RETURNING *
      `;
      return Response.json({ ok: true, banner: updated[0] });
    }

    const form = await request.formData();
    const id = String(form.get('id') || '').trim();
    if (!id) return Response.json({ error: 'Banner id required.' }, { status: 400 });

    const rows = await sql`SELECT * FROM banners WHERE id = ${id} LIMIT 1`;
    if (!rows.length) return Response.json({ error: 'Banner not found.' }, { status: 404 });
    const cur = rows[0];

    let nextImage = cur.image;
    const file = form.get('image');
    if (file && typeof file !== 'string' && file.size > 0) {
      const saved = await saveUploadedFile(file, {
        folder: 'banners',
        id: `${id}-${Date.now()}`,
      });
      nextImage = saved.imageUrl;
    }

    const updated = await sql`
      UPDATE banners
      SET eyebrow = ${String(form.get('eyebrow') ?? cur.eyebrow)},
          title_gold = ${String(form.get('title_gold') ?? cur.title_gold)},
          title_ivory = ${String(form.get('title_ivory') ?? cur.title_ivory)},
          telugu_text = ${String(form.get('telugu_text') ?? cur.telugu_text)},
          cta_text = ${String(form.get('cta_text') ?? cur.cta_text)},
          image = ${nextImage},
          active = ${form.get('active') === null ? cur.active : form.get('active') === 'true'}
      WHERE id = ${id}
      RETURNING *
    `;

    if (nextImage !== cur.image) {
      await safeDeleteLocalImage(cur.image);
    }

    return Response.json({ ok: true, banner: updated[0] });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to update banner' }, { status: 500 });
  }
}

export async function DELETE(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const { id } = await request.json();
    if (!id) return Response.json({ error: 'Banner id required.' }, { status: 400 });
    const sql = await init();
    const rows = await sql`DELETE FROM banners WHERE id = ${id} RETURNING image`;
    if (rows.length) {
      await safeDeleteLocalImage(rows[0].image);
    }
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to delete banner' }, { status: 500 });
  }
}
