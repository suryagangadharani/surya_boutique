import fs from 'node:fs/promises';
import { resolveLocalImagePath } from '../../../../lib/storage';

export const dynamic = 'force-dynamic';

const MIME_BY_EXT = {
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  avif: 'image/avif',
};

export async function GET(_request, { params }) {
  const { path: segments } = await params;
  if (!Array.isArray(segments) || segments.length !== 2) {
    return new Response('Not Found', { status: 404 });
  }

  const [folder, filename] = segments;
  const resolved = resolveLocalImagePath(folder, filename);
  if (!resolved) {
    return new Response('Not Found', { status: 404 });
  }

  try {
    const data = await fs.readFile(resolved);
    const ext = filename.split('.').pop()?.toLowerCase() || 'webp';
    const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';

    return new Response(data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(data.length),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Not Found', { status: 404 });
  }
}
