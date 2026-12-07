import { admin, verifySameOrigin } from '../../../../lib/auth';
import { init, hasDatabase } from '../../../../lib/db';
import { safeDeleteLocalImage, saveUploadedFile } from '../../../../lib/storage';
import { DEFAULT_SETTINGS } from '../../../../lib/defaults';

export const dynamic = 'force-dynamic';

const denied = () => Response.json({ error: 'Unauthorized' }, { status: 401 });
const badOrigin = () => Response.json({ error: 'Forbidden origin' }, { status: 403 });
const noDb = () => Response.json({ error: 'Database not configured' }, { status: 503 });

const ALLOWED_KEYS = new Set(Object.keys(DEFAULT_SETTINGS));

export async function PATCH(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const sql = await init();
    const body = await request.json();

    for (const [key, value] of Object.entries(body || {})) {
      if (!ALLOWED_KEYS.has(key)) continue;
      await sql`
        INSERT INTO site_settings (key, value, updated_at)
        VALUES (${key}, ${String(value ?? '')}, now())
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
      `;
    }

    const rows = await sql`SELECT key, value FROM site_settings`;
    const settings = { ...DEFAULT_SETTINGS };
    for (const row of rows) settings[row.key] = row.value;

    return Response.json({ ok: true, settings });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to update settings' }, { status: 500 });
  }
}

export async function POST(request) {
  if (!(await admin())) return denied();
  if (!verifySameOrigin(request)) return badOrigin();
  if (!hasDatabase()) return noDb();

  try {
    const form = await request.formData();
    const key = String(form.get('key') || '').trim();
    const file = form.get('image');
    if (!ALLOWED_KEYS.has(key) || !file || typeof file === 'string') {
      return Response.json({ error: 'Valid setting key and image required.' }, { status: 400 });
    }

    const sql = await init();
    const prev = await sql`SELECT value FROM site_settings WHERE key = ${key} LIMIT 1`;
    const saved = await saveUploadedFile(file, {
      folder: 'branding',
      id: `${key}-${Date.now()}`,
    });

    await sql`
      INSERT INTO site_settings (key, value, updated_at)
      VALUES (${key}, ${saved.imageUrl}, now())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
    `;

    if (prev[0]?.value) {
      await safeDeleteLocalImage(prev[0].value);
    }

    return Response.json({ ok: true, url: saved.imageUrl });
  } catch (err) {
    return Response.json({ error: err?.message || 'Failed to upload setting image' }, { status: 500 });
  }
}
