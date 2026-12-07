import { pingDatabase } from '../../../lib/db';
import { checkStorageHealth } from '../../../lib/storage';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [dbHealth, storageHealth] = await Promise.all([
    pingDatabase(),
    checkStorageHealth(),
  ]);

  const healthy = dbHealth.ok && storageHealth.ok;

  return Response.json(
    {
      status: healthy ? 'ok' : 'degraded',
      checks: {
        app: 'ok',
        database: dbHealth.ok ? 'ok' : 'unavailable',
        storage: storageHealth.ok ? 'ok' : 'unavailable',
      },
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503 }
  );
}
