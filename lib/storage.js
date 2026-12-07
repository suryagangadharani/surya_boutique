import fs from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';

export const ALLOWED_FOLDERS = ['designs', 'categories', 'banners', 'branding'];

const SAFE_FILENAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,160}\.(webp|jpg|jpeg|png|gif|avif)$/i;

export function getMaxUploadBytes() {
  const mb = Number(process.env.MAX_UPLOAD_SIZE_MB || 10);
  return (Number.isFinite(mb) && mb > 0 ? mb : 10) * 1024 * 1024;
}

export function getUploadRoot() {
  return process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.resolve(process.cwd(), 'uploads');
}

export async function ensureUploadDirs() {
  const root = getUploadRoot();
  await fs.mkdir(root, { recursive: true });
  await Promise.all(
    ALLOWED_FOLDERS.map((folder) => fs.mkdir(path.join(root, folder), { recursive: true }))
  );
  return root;
}

export async function checkStorageHealth() {
  try {
    const root = await ensureUploadDirs();
    await fs.access(root, constants.R_OK | constants.W_OK);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'storage_unavailable' };
  }
}

// Simple concurrency semaphore (max 2 concurrent Sharp/HEIC jobs to protect VPS RAM)
let activeJobs = 0;
const waitQueue = [];
const MAX_CONCURRENT_JOBS = Number(process.env.IMAGE_CONCURRENCY || 2);

async function runWithConcurrency(fn) {
  if (activeJobs >= MAX_CONCURRENT_JOBS) {
    await new Promise((resolve) => waitQueue.push(resolve));
  }
  activeJobs += 1;
  try {
    return await fn();
  } finally {
    activeJobs -= 1;
    const next = waitQueue.shift();
    if (next) next();
  }
}

/**
 * Inspects file magic bytes to validate actual image contents
 * and reject disguised executables, scripts, or HTML/SVG uploads.
 */
export function detectImageKind(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  // GIF: GIF87a or GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return 'gif';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  // ISO BMFF (AVIF / HEIC / HEIF): ....ftyp<brand>
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand === 'avif' || brand === 'avis') return 'avif';
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heif'].includes(brand)) {
      return 'heic';
    }
  }

  return null;
}

async function decodeHeicIfNeeded(buffer, kind) {
  if (kind !== 'heic') return buffer;

  // Attempt native Sharp first; fall back to pure-JS/WASM heic-convert when libheif lacks HEVC
  try {
    await sharp(buffer).metadata();
    // Force full decode test on a tiny resize to ensure HEVC codec is actually available
    await sharp(buffer).resize(16, 16, { fit: 'inside' }).png().toBuffer();
    return buffer;
  } catch {
    const heicConvert = (await import('heic-convert')).default;
    const output = await heicConvert({
      buffer,
      format: 'PNG',
    });
    return Buffer.from(output);
  }
}

export async function processAndSaveImage({
  buffer,
  folder = 'designs',
  id = randomUUID(),
  generateThumb = false,
}) {
  if (!ALLOWED_FOLDERS.includes(folder)) {
    throw new Error('Invalid upload folder');
  }
  const maxBytes = getMaxUploadBytes();
  if (!Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > maxBytes) {
    throw new Error(`Image file must be non-empty and under ${Math.round(maxBytes / (1024 * 1024))} MB`);
  }

  const kind = detectImageKind(buffer);
  if (!kind) {
    throw new Error('Unsupported or invalid image file content');
  }

  return runWithConcurrency(async () => {
    const root = await ensureUploadDirs();
    const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, '') || randomUUID();
    const targetDir = path.join(root, folder);

    // Preserve animated GIFs directly after validating through Sharp
    if (kind === 'gif') {
      const meta = await sharp(buffer, { animated: true }).metadata();
      if ((meta.pages || 1) > 1) {
        const filename = `${safeId}.gif`;
        await fs.writeFile(path.join(targetDir, filename), buffer);
        const url = `/api/images/${folder}/${filename}`;
        return {
          imageUrl: url,
          thumbnailUrl: generateThumb ? url : '',
        };
      }
    }

    const decodedBuffer = await decodeHeicIfNeeded(buffer, kind);

    // Optimize to high-quality WebP preserving Maggam beadwork & zari embroidery details
    const mainBuffer = await sharp(decodedBuffer, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({
        width: 2000,
        height: 2000,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({
        quality: 90,
        effort: 4,
        smartSubsample: true,
      })
      .toBuffer();

    const mainFilename = `${safeId}.webp`;
    await fs.writeFile(path.join(targetDir, mainFilename), mainBuffer);
    const imageUrl = `/api/images/${folder}/${mainFilename}`;

    let thumbnailUrl = '';
    if (generateThumb) {
      const thumbBuffer = await sharp(decodedBuffer, { limitInputPixels: 40_000_000 })
        .rotate()
        .resize({
          width: 720,
          height: 900,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({
          quality: 84,
          effort: 4,
        })
        .toBuffer();

      const thumbFilename = `${safeId}-thumb.webp`;
      await fs.writeFile(path.join(targetDir, thumbFilename), thumbBuffer);
      thumbnailUrl = `/api/images/${folder}/${thumbFilename}`;
    }

    return { imageUrl, thumbnailUrl };
  });
}

export async function saveUploadedFile(file, { folder = 'designs', id = randomUUID(), generateThumb = false } = {}) {
  if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
    throw new Error('No image file provided');
  }
  const maxBytes = getMaxUploadBytes();
  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error(`Image size must be under ${Math.round(maxBytes / (1024 * 1024))} MB`);
  }
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  return processAndSaveImage({ buffer, folder, id, generateThumb });
}

export function resolveLocalImagePath(folder, filename) {
  if (!ALLOWED_FOLDERS.includes(folder)) return null;
  if (!SAFE_FILENAME_RE.test(filename)) return null;
  const root = getUploadRoot();
  const folderPath = path.resolve(root, folder);
  const resolved = path.resolve(folderPath, filename);
  if (!resolved.startsWith(folderPath + path.sep)) return null;
  return resolved;
}

export async function safeDeleteLocalImage(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('/api/images/')) return;
  const parts = url.replace(/^\/api\/images\//, '').split('/');
  if (parts.length !== 2) return;
  const [folder, filename] = parts;
  const resolved = resolveLocalImagePath(folder, filename);
  if (!resolved) return;

  try {
    await fs.unlink(resolved);
  } catch {
    // Ignore missing file
  }

  // Clean up paired thumbnail if applicable
  if (!filename.includes('-thumb.')) {
    const thumbName = filename.replace(/\.[^.]+$/, '-thumb.webp');
    const thumbPath = resolveLocalImagePath(folder, thumbName);
    if (thumbPath) {
      try {
        await fs.unlink(thumbPath);
      } catch {
        // Ignore
      }
    }
  }
}
