import { connection } from "next/server";
import { keepPricesFresh } from "@/lib/quote-refresh";
import { listCatalogProducts } from "@/lib/catalog-store";

export async function GET() {
  await connection();
  await keepPricesFresh();
  return Response.json(
    { mode: "demo", products: await listCatalogProducts() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
