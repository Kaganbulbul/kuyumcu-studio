import type { NextRequest } from "next/server";
import { getProductPhoto } from "@/lib/catalog-store";
import { isPanelSignedIn } from "@/lib/panel-auth";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const requested = request.nextUrl.searchParams.get("foto");
  if (requested !== null && !/^\d{1,9}$/.test(requested)) return new Response(null, { status: 404 });
  const photo = getProductPhoto(id, {
    photoId: requested === null ? null : Number(requested),
    small: request.nextUrl.searchParams.get("boyut") === "kucuk",
    includeDraft: await isPanelSignedIn(),
  });
  if (!photo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      "Content-Type": photo.type,
      // Every upload gets a new photo id, so a named photo never changes.
      "Cache-Control": requested !== null && photo.published ? "private, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
