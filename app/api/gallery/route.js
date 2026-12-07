import { init, hasDatabase } from '../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!hasDatabase()) {
    return Response.json({ error: 'Database not configured or unavailable' }, { status: 503 });
  }
  try {
    const sql = await init();
    const rows = await sql`SELECT * FROM designs WHERE published = true ORDER BY featured DESC, created_at DESC`;
    return Response.json(rows);
  } catch {
    return Response.json({ error: 'Database not configured or unavailable' }, { status: 503 });
  }
}
