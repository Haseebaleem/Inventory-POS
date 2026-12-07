import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import sharp from "sharp";
import { del, put } from "@vercel/blob";
import { env } from "../config/env.js";
import { AppError } from "./errors.js";

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) cb(null, true);
    else cb(AppError.badRequest("Only JPEG, PNG or WebP images are allowed"));
  },
});

/** Vercel Blob when its token is set (serverless has no writable disk), else the local upload folder. */
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

/** Resize to a WebP and store it. Returns an https URL (Blob) or `/uploads/<folder>/<name>`. */
export async function storeImage(buffer: Buffer, folder: "products" | "logos", maxWidth: number): Promise<string> {
  let out: Buffer;
  try {
    out = await sharp(buffer).rotate().resize({ width: maxWidth, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw AppError.badRequest("The file is not a readable image");
  }
  const name = `${randomUUID()}.webp`;
  if (useBlob()) {
    const blob = await put(`${folder}/${name}`, out, {
      access: "public",
      contentType: "image/webp",
      cacheControlMaxAge: 31_536_000,
    });
    return blob.url;
  }
  const file = path.join(env.UPLOAD_DIR, folder, name);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, out);
  return `/uploads/${folder}/${name}`;
}

/** Remove a stored image by its saved URL. Never throws. */
export async function removeImage(url: string | null | undefined): Promise<void> {
  if (!url) return;
  try {
    if (/^https?:\/\//.test(url)) {
      if (useBlob()) await del(url);
      return;
    }
    if (!url.startsWith("/uploads/")) return;
    await fs.unlink(path.join(env.UPLOAD_DIR, url.slice("/uploads/".length)));
  } catch {
    // already gone
  }
}
