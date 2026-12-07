'use client';

const MAX_DIMENSION = 1800;
const TARGET_MAX_BYTES = 1.6 * 1024 * 1024; // ~1.6 MB high-clarity WebP/JPEG

export function isHeicFile(file) {
  const type = String(file?.type || '').toLowerCase();
  const name = String(file?.name || '').toLowerCase();
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  );
}

/**
 * Converts HEIC/HEIF files to JPEG in-browser and compresses oversized images
 * while preserving crisp embroidery & beadwork details.
 */
export async function prepareUploadImage(rawFile) {
  if (!rawFile) throw new Error('No file provided');

  let workingBlob = rawFile;
  let baseName = (rawFile.name || 'design').replace(/\.[^.]+$/, '');

  if (isHeicFile(rawFile)) {
    const heic2any = (await import('heic2any')).default;
    const converted = await heic2any({
      blob: rawFile,
      toType: 'image/jpeg',
      quality: 0.92,
    });
    workingBlob = Array.isArray(converted) ? converted[0] : converted;
  }

  // Keep animated GIFs intact if within server limit
  if (workingBlob.type === 'image/gif' && workingBlob.size <= 3.5 * 1024 * 1024) {
    return new File([workingBlob], `${baseName}.gif`, { type: 'image/gif' });
  }

  const objectUrl = URL.createObjectURL(workingBlob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to read image "${rawFile.name}"`));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    // Skip re-encoding if already small and within max dimensions & allowed web format
    const standardWebTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (
      scale === 1 &&
      workingBlob.size <= TARGET_MAX_BYTES &&
      standardWebTypes.includes(workingBlob.type)
    ) {
      return workingBlob instanceof File
        ? workingBlob
        : new File([workingBlob], `${baseName}.jpg`, { type: workingBlob.type });
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    const outType = 'image/webp';
    let quality = 0.88;
    let outBlob = await new Promise((res) => canvas.toBlob(res, outType, quality));

    if (!outBlob) {
      outBlob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.88));
    }

    while (outBlob && outBlob.size > 3.2 * 1024 * 1024 && quality > 0.62) {
      quality -= 0.08;
      outBlob = await new Promise((res) => canvas.toBlob(res, outBlob.type || 'image/jpeg', quality));
    }

    if (!outBlob) {
      throw new Error(`Compression failed for "${rawFile.name}"`);
    }

    const ext = outBlob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([outBlob], `${baseName}.${ext}`, { type: outBlob.type });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
