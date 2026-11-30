import type { PriceInputs } from "./pricing.ts";

type DemoPricing = Pick<PriceInputs, "weightMilligrams" | "purityMillesimal" | "additionalMillesimal">;

// Kaynaklar ve ek milyem varsayımları: docs/plan.md, "Demo katalog girdileri".
export const demoPricing: Readonly<Record<string, DemoPricing>> = {
  "ince-halka": { weightMilligrams: 7000, purityMillesimal: 916, additionalMillesimal: 300 },
  isik: { weightMilligrams: 5000, purityMillesimal: 585, additionalMillesimal: 300 },
  dugum: { weightMilligrams: 9000, purityMillesimal: 916, additionalMillesimal: 300 },
  denge: { weightMilligrams: 2500, purityMillesimal: 585, additionalMillesimal: 300 },
  bismark: { weightMilligrams: 3200, purityMillesimal: 585, additionalMillesimal: 300 },
  "yalin-kelepce": { weightMilligrams: 4440, purityMillesimal: 585, additionalMillesimal: 300 },
  "soz-alyans": { weightMilligrams: 4780, purityMillesimal: 585, additionalMillesimal: 300 },
  "isilti-set": { weightMilligrams: 10200, purityMillesimal: 585, additionalMillesimal: 300 },
  "ceyrek-altin": { weightMilligrams: 1754, purityMillesimal: 916, additionalMillesimal: 0 },
  "yarim-altin": { weightMilligrams: 3508, purityMillesimal: 916, additionalMillesimal: 0 },
  "tam-altin": { weightMilligrams: 7016, purityMillesimal: 916, additionalMillesimal: 0 },
  "ata-altin": { weightMilligrams: 7216, purityMillesimal: 916, additionalMillesimal: 0 },
  "gram-altin": { weightMilligrams: 1000, purityMillesimal: 995, additionalMillesimal: 0 },
  "gram-altin-5": { weightMilligrams: 5000, purityMillesimal: 995, additionalMillesimal: 0 },
  "gram-altin-10": { weightMilligrams: 10000, purityMillesimal: 995, additionalMillesimal: 0 },
  "burma-bilezik": { weightMilligrams: 15100, purityMillesimal: 916, additionalMillesimal: 300 },
  "halkali-bileklik": { weightMilligrams: 5000, purityMillesimal: 585, additionalMillesimal: 300 },
  "acik-kelepce": { weightMilligrams: 5290, purityMillesimal: 585, additionalMillesimal: 300 },
  "top-kupe": { weightMilligrams: 1830, purityMillesimal: 585, additionalMillesimal: 300 },
  "plaka-kolye": { weightMilligrams: 2350, purityMillesimal: 585, additionalMillesimal: 300 },
  "sovalye-yuzuk": { weightMilligrams: 2390, purityMillesimal: 585, additionalMillesimal: 300 },
  "uclu-set": { weightMilligrams: 10100, purityMillesimal: 585, additionalMillesimal: 300 },
};
