import { connection } from "next/server";
import { listCatalogProducts } from "@/lib/catalog-store";

export async function GET() {
  await connection();
  return Response.json(
    { mode: "demo", products: await listCatalogProducts() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
