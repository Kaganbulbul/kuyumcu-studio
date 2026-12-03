import { after } from "next/server";
import { applyCatalogQuote, getQuoteStatus, recordQuoteFailure } from "./catalog-store";
import { fetchHasAltinSalesQuote } from "./ozan-doviz";

/** One check of the quote source: saves the new prices, or records the failure and throws. */
export async function refreshPrices() {
  const startedAt = new Date().toISOString();
  let quoteKurusPerGram: number;
  try {
    ({ quoteKurusPerGram } = await fetchHasAltinSalesQuote());
  } catch (error) {
    await recordQuoteFailure(startedAt);
    throw error;
  }
  const result = await applyCatalogQuote(quoteKurusPerGram, startedAt);
  return { ...result, quoteKurusPerGram, observedAt: startedAt };
}

// Scheduled calls are not reliable on free hosting, so visits also check the quote:
// at most once a minute in the background, and before rendering once prices are 10 minutes old.
const backgroundAfterMs = 60 * 1000;
const waitAfterMs = 10 * 60 * 1000;
let running: Promise<void> | undefined;

export async function keepPricesFresh() {
  if (process.env.KUYUMCU_VISIT_QUOTES === "off") return; // tests use a fixed quote
  const { lastCheck } = await getQuoteStatus();
  const age = lastCheck ? Date.now() - Date.parse(lastCheck.startedAt) : Infinity;
  if (age < backgroundAfterMs) return;
  running ??= refreshPrices().then(() => undefined, () => undefined).finally(() => { running = undefined; });
  if (age >= waitAfterMs) await running;
  else after(() => running);
}
