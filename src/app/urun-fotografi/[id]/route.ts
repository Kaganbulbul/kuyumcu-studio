import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import { getProductPhoto } from "@/lib/catalog-store";
import { isPanelSignedIn } from "@/lib/panel-auth";

type Photo = { bytes: Uint8Array; type: string };
const photoVariants = new Map<string, Promise<Photo>>();

async function resizePhoto(photo: Photo, width: number): Promise<Photo> {
  const bytes = await sharp(photo.bytes, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize(width, width, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 77 })
    .toBuffer();
  return bytes.length < photo.bytes.length ? { bytes, type: "image/webp" } : photo;
}

function photoVariant(photo: Photo, width: number) {
  const key = `${width}:${createHash("sha256").update(photo.bytes).digest("hex")}`;
  const cached = photoVariants.get(key);
  if (cached) return cached;

  const variant = resizePhoto(photo, width).catch(() => {
    if (photoVariants.get(key) === variant) photoVariants.delete(key);
    return photo;
  });
  if (photoVariants.size >= 32) photoVariants.delete(photoVariants.keys().next().value!);
  photoVariants.set(key, variant);
  return variant;
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const requested = request.nextUrl.searchParams.get("foto");
  if (requested !== null && !/^\d{1,9}$/.test(requested)) return new Response(null, { status: 404 });
  const size = request.nextUrl.searchParams.get("boyut");
  const options = {
    photoId: requested === null ? null : Number(requested),
    small: size === "kucuk" || size === "mini",
  };
  const photo = getProductPhoto(id, { ...options, includeDraft: false }) ??
    (await isPanelSignedIn() ? getProductPhoto(id, { ...options, includeDraft: true }) : undefined);
  if (!photo) return new Response(null, { status: 404 });
  const width = size === "mini" ? 340 : size === "orta" ? 820 : null;
  const image = width === null ? photo : await photoVariant(photo, width);
  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.type,
      // Every upload gets a new photo id, so a named photo never changes.
      "Cache-Control": requested !== null && photo.published ? "private, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
