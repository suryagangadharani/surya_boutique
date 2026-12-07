import { randomUUID } from 'node:crypto';
import { admin, verifySameOrigin } from '../../../../lib/auth';
import { findUniqueCategoryPrefix, hasDatabase, init } from '../../../../lib/db';
import { safeDeleteLocalImage, saveUploadedFile } from '../../../../lib/storage';
import { sanitizeCodePrefix, toSlug } from '../../../../lib/defaults';

export const dynamic = 'force-dynamic';

const denied = () => Response.json({ error: 'Unauthorized' }, { status: 401 });
const badOrigin = () => Response.json({ error: 'Forbidden origin' }, { status: 403 });
const noDb = () => Response.json({ error: 'Database not configured' }, { status: 503 });

export async function GET() {
  if (!(await admin())) return denied();
  if (!hasDatabase()) return noDb();

  const sql = await init();
  const [categories, counts] = await Promise.all([
    sql`SELECT * FROM categories ORDER BY sort_order ASC, created_at ASC`,
    sql`SELECT category, COUNT(*)::int AS count FROM designs GROUP BY category`,
  ]);

  const countMap = Object.fromEntries(counts.map((c) => [c.category, c.count]));
  return Response.json(
    categories.map((c) => ({ ...c, design_count: countMap[c.name] || 0 }))
  );
}

export async function POST(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const contentType = request.headers.get('content-type') || '';
    let name = '';
    let nameTe = '';
    let rawPrefix = '';
    let iconKey = 'maggam';
    let visible = true;
    let coverImage = '/images/cat-maggam.jpg';

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      name = String(form.get('name') || '').trim();
      nameTe = String(form.get('name_te') || '').trim();
      rawPrefix = String(form.get('code_prefix') || '').trim();
      iconKey = String(form.get('icon_key') || 'maggam').trim();
      visible = form.get('visible') !== 'false';
      const file = form.get('cover_image');
      if (file && typeof file !== 'string' && file.size > 0) {
        const saved = await saveUploadedFile(file, {
          folder: 'categories',
          id: randomUUID().slice(0, 12),
        });
        coverImage = saved.imageUrl;
      } else if (typeof form.get('cover_url') === 'string' && form.get('cover_url').trim()) {
        coverImage = form.get('cover_url').trim();
      }
    } else {
      const body = await request.json();
      name = String(body.name || '').trim();
      nameTe = String(body.name_te || '').trim();
      rawPrefix = String(body.code_prefix || '').trim();
      iconKey = String(body.icon_key || 'maggam').trim();
      visible = body.visible !== false;
      if (body.cover_image) coverImage = String(body.cover_image).trim();
    }

    if (!name) {
      return Response.json({ error: 'Category name is required.' }, { status: 400 });
    }

    const sql = await init();
    const slug = toSlug(name);
    const existing = await sql`
      SELECT id FROM categories WHERE lower(name) = lower(${name}) OR slug = ${slug} LIMIT 1
    `;
    if (existing.length) {
      return Response.json({ error: 'A category with this name already exists.' }, { status: 409 });
    }

    let codePrefix = '';
    if (rawPrefix) {
      const clean = sanitizeCodePrefix(rawPrefix, name);
      const conflict = await sql`
        SELECT id, name FROM categories WHERE upper(code_prefix) = upper(${clean}) LIMIT 1
      `;
      if (conflict.length) {
        return Response.json(
          { error: `Prefix "${clean}" is already used by "${conflict[0].name}". Choose a unique prefix.` },
          { status: 409 }
        );
      }
      codePrefix = clean;
    } else {
      codePrefix = await findUniqueCategoryPrefix(sql, '', name);
    }

    const maxOrder = await sql`SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM categories`;
    const id = `cat-${randomUUID().slice(0, 8)}`;
    const rows = await sql`
      INSERT INTO categories (id, name, name_te, slug, cover_image, icon_key, code_prefix, next_seq, sort_order, visible)
      VALUES (${id}, ${name}, ${nameTe}, ${slug}, ${coverImage}, ${iconKey}, ${codePrefix}, ${1}, ${(maxOrder[0]?.max_order ?? 0) + 1}, ${visible})
      RETURNING *
    `;
    return Response.json({ ok: true, category: { ...rows[0], design_count: 0 } });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to create category' }, { status: 500 });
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
          await sql`UPDATE categories SET sort_order = ${i + 1} WHERE id = ${body.orderedIds[i]}`;
        }
        return Response.json({ ok: true });
      }

      const id = String(body.id || '').trim();
      if (!id) return Response.json({ error: 'Category id is required.' }, { status: 400 });

      const currentRows = await sql`SELECT * FROM categories WHERE id = ${id} LIMIT 1`;
      if (!currentRows.length) return Response.json({ error: 'Category not found.' }, { status: 404 });
      const current = currentRows[0];

      const nextName = String(body.name ?? current.name).trim();
      const nextNameTe = String(body.name_te ?? current.name_te ?? '').trim();
      const nextSlug = nextName === current.name ? current.slug : toSlug(nextName);
      const nextVisible = body.visible === undefined ? current.visible : Boolean(body.visible);
      const nextIcon = String(body.icon_key ?? current.icon_key ?? 'maggam');
      const nextCover = String(body.cover_image ?? current.cover_image ?? '');
      const nextPrefix = body.code_prefix
        ? sanitizeCodePrefix(body.code_prefix, nextName)
        : current.code_prefix;

      if (nextPrefix && nextPrefix !== current.code_prefix) {
        const conflict = await sql`
          SELECT name FROM categories WHERE upper(code_prefix) = upper(${nextPrefix}) AND id <> ${id} LIMIT 1
        `;
        if (conflict.length) {
          return Response.json(
            { error: `Prefix "${nextPrefix}" is already used by "${conflict[0].name}".` },
            { status: 409 }
          );
        }
      }

      if (nextName !== current.name) {
        await sql`UPDATE designs SET category = ${nextName} WHERE category = ${current.name}`;
      }

      const updated = await sql`
        UPDATE categories
        SET name = ${nextName}, name_te = ${nextNameTe}, slug = ${nextSlug}, visible = ${nextVisible}, icon_key = ${nextIcon}, cover_image = ${nextCover}, code_prefix = ${nextPrefix}
        WHERE id = ${id}
        RETURNING *
      `;
      return Response.json({ ok: true, category: updated[0] });
    }

    const form = await request.formData();
    const id = String(form.get('id') || '').trim();
    if (!id) return Response.json({ error: 'Category id is required.' }, { status: 400 });

    const currentRows = await sql`SELECT * FROM categories WHERE id = ${id} LIMIT 1`;
    if (!currentRows.length) return Response.json({ error: 'Category not found.' }, { status: 404 });
    const current = currentRows[0];

    const nextName = String(form.get('name') ?? current.name).trim();
    const nextNameTe = String(form.get('name_te') ?? current.name_te ?? '').trim();
    const nextSlug = nextName === current.name ? current.slug : toSlug(nextName);
    const nextVisible = form.get('visible') === null ? current.visible : form.get('visible') === 'true';
    const nextIcon = String(form.get('icon_key') ?? current.icon_key ?? 'maggam');
    const rawPrefix = form.get('code_prefix');
    const nextPrefix =
      rawPrefix && String(rawPrefix).trim()
        ? sanitizeCodePrefix(String(rawPrefix), nextName)
        : current.code_prefix;

    if (nextPrefix && nextPrefix !== current.code_prefix) {
      const conflict = await sql`
        SELECT name FROM categories WHERE upper(code_prefix) = upper(${nextPrefix}) AND id <> ${id} LIMIT 1
      `;
      if (conflict.length) {
        return Response.json(
          { error: `Prefix "${nextPrefix}" is already used by "${conflict[0].name}".` },
          { status: 409 }
        );
      }
    }

    let nextCover = current.cover_image;
    const file = form.get('cover_image');
    if (file && typeof file !== 'string' && file.size > 0) {
      const saved = await saveUploadedFile(file, {
        folder: 'categories',
        id: `${id}-${Date.now()}`,
      });
      nextCover = saved.imageUrl;
    }

    if (nextName !== current.name) {
      await sql`UPDATE designs SET category = ${nextName} WHERE category = ${current.name}`;
    }

    const updated = await sql`
      UPDATE categories
      SET name = ${nextName}, name_te = ${nextNameTe}, slug = ${nextSlug}, visible = ${nextVisible}, icon_key = ${nextIcon}, cover_image = ${nextCover}, code_prefix = ${nextPrefix}
      WHERE id = ${id}
      RETURNING *
    `;

    if (nextCover !== current.cover_image) {
      await safeDeleteLocalImage(current.cover_image);
    }

    return Response.json({ ok: true, category: updated[0] });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to update category' }, { status: 500 });
  }
}

export async function DELETE(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const { id } = await request.json();
    if (!id) return Response.json({ error: 'Category id is required.' }, { status: 400 });

    const sql = await init();
    const rows = await sql`SELECT * FROM categories WHERE id = ${id} LIMIT 1`;
    if (!rows.length) return Response.json({ error: 'Category not found.' }, { status: 404 });

    const cat = rows[0];
    const countRows = await sql`SELECT COUNT(*)::int AS count FROM designs WHERE category = ${cat.name}`;
    if ((countRows[0]?.count ?? 0) > 0) {
      return Response.json(
        {
          error: `Cannot delete "${cat.name}" while it contains ${countRows[0].count} design(s). Reassign or delete those designs first.`,
        },
        { status: 400 }
      );
    }

    await sql`DELETE FROM categories WHERE id = ${id}`;
    await safeDeleteLocalImage(cat.cover_image);
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to delete category' }, { status: 500 });
  }
}
