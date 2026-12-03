import { createHash, timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { applyCatalogQuote, recordQuoteFailure } from "@/lib/catalog-store";
import { fetchHasAltinSalesQuote } from "@/lib/ozan-doviz";

// The hosted version of `npm run prices`: a scheduler calls this every 10 minutes
// with "Authorization: Bearer <CRON_SECRET>". Vercel Cron sends that header itself.
function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 20) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`));
}

export async function GET(request: Request) {
  await connection();
  if (!authorized(request)) return Response.json({ status: "unauthorized" }, { status: 401 });
  const startedAt = new Date().toISOString();
  let quoteKurusPerGram: number;
  try {
    ({ quoteKurusPerGram } = await fetchHasAltinSalesQuote());
  } catch {
    // Saved prices stay as they are. The panel shows the failed check.
    await recordQuoteFailure(startedAt);
    return Response.json({ status: "quote-failed" }, { status: 502 });
  }
  const result = await applyCatalogQuote(quoteKurusPerGram, startedAt);
  return Response.json({ ...result, quoteKurusPerGram, observedAt: startedAt });
}
