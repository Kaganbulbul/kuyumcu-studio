import { setTimeout as wait } from "node:timers/promises";
import { applyCatalogQuote, recordQuoteFailure } from "../src/lib/catalog-store.ts";
import { fetchHasAltinSalesQuote } from "../src/lib/ozan-doviz.ts";

async function refresh() {
  const startedAt = new Date().toISOString();
  let quoteKurusPerGram: number;
  try {
    ({ quoteKurusPerGram } = await fetchHasAltinSalesQuote());
  } catch (error) {
    await recordQuoteFailure(startedAt);
    throw error;
  }
  const result = await applyCatalogQuote(quoteKurusPerGram, startedAt);
  console.log(JSON.stringify({ ...result, quoteKurusPerGram, observedAt: startedAt }));
}

const [intervalArgument, ...extraArguments] = process.argv.slice(2);
const intervalSeconds = intervalArgument === undefined ? undefined : Number(intervalArgument);
if (extraArguments.length || (intervalSeconds !== undefined &&
    (!Number.isInteger(intervalSeconds) || intervalSeconds < 1 || intervalSeconds > 86400))) {
  throw new Error("Kontrol aralığı saniye olarak 1 ile 86400 arasında olmalı.");
}

if (intervalSeconds === undefined) {
  await refresh();
} else {
  for (;;) {
    try {
      await refresh();
    } catch (error) {
      console.error("Fiyat güncellemesi başarısız. Kaydedilmiş fiyatlar korunuyor.", error);
    }
    await wait(intervalSeconds * 1000);
  }
}
