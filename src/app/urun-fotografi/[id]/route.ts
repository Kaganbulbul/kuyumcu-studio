import { connection } from "next/server";
import { getProductPhoto } from "@/lib/catalog-store";
import { isPanelSignedIn } from "@/lib/panel-auth";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await context.params;
  const photo = getProductPhoto(id, await isPanelSignedIn());
  if (!photo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
