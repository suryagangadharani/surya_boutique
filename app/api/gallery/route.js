import { attachCoverAndCounts, hasDatabase, init } from '../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!hasDatabase()) {
    return Response.json({ error: 'Database not configured or unavailable' }, { status: 503 });
  }
  try {
    const sql = await init();
    const rows = await sql`SELECT * FROM designs WHERE published = true ORDER BY featured DESC, created_at DESC`;
    const hydrated = await attachCoverAndCounts(sql, rows);
    return Response.json(hydrated);
  } catch {
    return Response.json({ error: 'Database not configured or unavailable' }, { status: 503 });
  }
}
