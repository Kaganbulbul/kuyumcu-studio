import sharp from "sharp";
import type { UploadedPhoto } from "./catalog-store.ts";

export const photoByteLimit = 8_000_000;

function open(bytes: Uint8Array) {
  return sharp(bytes, { limitInputPixels: 60_000_000 });
}

async function assertPhoto(bytes: Uint8Array) {
  if (bytes.byteLength > photoByteLimit) throw new RangeError("Fotoğraf boyutu");
  const { format } = await open(bytes).metadata();
  if (format !== "jpeg" && format !== "png" && format !== "webp") throw new RangeError("Fotoğraf biçimi");
}

// Re-encoding also drops camera metadata such as location.
function resize(bytes: Uint8Array, width: number, quality: number) {
  return open(bytes).rotate().resize(width, width, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer();
}

export async function prepareProductPhoto(bytes: Uint8Array): Promise<UploadedPhoto> {
  await assertPhoto(bytes);
  const [full, small] = await Promise.all([resize(bytes, 1400, 82), resize(bytes, 520, 78)]);
  return { full, small, type: "image/webp" };
}

export async function prepareSiteImage(bytes: Uint8Array) {
  await assertPhoto(bytes);
  return { bytes: await resize(bytes, 1800, 78), type: "image/webp" };
}
