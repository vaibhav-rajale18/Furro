import multer from "multer";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { fail } from "../middleware/errors.js";
export const folder = fileURLToPath(new URL("../uploads/", import.meta.url));
export const upload = multer({
  limits: {
    fileSize: 5 * 1024 * 1024,
    fields: 20,
    files: 1,
    parts: 22,
    fieldSize: 65536,
  },
  fileFilter(req, file, done) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
      return done(
        Object.assign(new Error("Use JPEG, PNG or WebP"), {
          status: 400,
          safe: true,
        }),
      );
    done(null, true);
  },
}).single("photo");
export async function remove(photo) {
  if (photo?.startsWith("/uploads/"))
    await unlink(folder + photo.slice(9)).catch(() =>
      console.warn("Could not remove pet photo"),
    );
}
export async function savePhoto(file) {
  const filename = randomUUID() + ".webp";
  const image = sharp(file.buffer, { limitInputPixels: 40000000 });
  const meta = await image.metadata().catch(() => null);
  if (!meta || "image/" + meta.format !== file.mimetype)
    fail(400, "Invalid image");
  try {
    await image
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp()
      .toFile(folder + filename);
  } catch {
    await remove("/uploads/" + filename);
    fail(400, "Could not save image");
  }
  return "/uploads/" + filename;
}
