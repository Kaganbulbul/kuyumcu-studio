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

// Visits read the live quote before rendering, at most every 15 seconds, so a sudden rise
// can never leave a price below its tolerance. Scheduled calls are only a backup.
const checkEveryMs = 15 * 1000;
let running: Promise<void> | undefined;

export async function keepPricesFresh() {
  if (process.env.KUYUMCU_VISIT_QUOTES === "off") return; // tests use a fixed quote
  const { lastCheck } = await getQuoteStatus();
  const age = lastCheck ? Date.now() - Date.parse(lastCheck.startedAt) : Infinity;
  if (age < checkEveryMs) return;
  running ??= refreshPrices().then(() => undefined, () => undefined).finally(() => { running = undefined; });
  await running;
}
