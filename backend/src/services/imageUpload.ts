import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import multer from 'multer';
import { put, del } from '@vercel/blob';
import { env } from '../config/env';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    if (!ok) return cb(new Error('Only JPEG, PNG, WebP allowed'));
    cb(null, true);
  },
});

/** Vercel Blob when its token is set (serverless: no writable disk), else the local upload folder. */
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/**
 * Resize to a JPEG and store it. Returns the URL saved in the database:
 * an absolute https URL on Blob, or `/uploads/products/<name>` on disk.
 */
export async function storeImage(buffer: Buffer, prefix: string, maxWidth = 800): Promise<string> {
  const jpeg = await sharp(buffer).resize({ width: maxWidth, withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
  const filename = `${prefix}${randomUUID()}.jpg`;
  if (useBlob()) {
    const blob = await put(`products/${filename}`, jpeg, { access: 'public', contentType: 'image/jpeg' });
    return blob.url;
  }
  const outputPath = path.join(env.UPLOAD_DIR, 'products', filename);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, jpeg);
  return `/uploads/products/${filename}`;
}

/** Remove a stored image by the URL saved in the database. Never throws. */
export async function removeStoredImage(url: string | null | undefined): Promise<void> {
  if (!url) return;
  try {
    if (/^https?:\/\//.test(url)) {
      if (useBlob()) await del(url);
      return;
    }
    await fs.unlink(path.join(process.cwd(), url.replace(/^\//, '')));
  } catch {
    // already gone
  }
}
