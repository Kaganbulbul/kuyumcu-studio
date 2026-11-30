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
  "ceyrek-altin": { weightMilligrams: 1750, purityMillesimal: 916, additionalMillesimal: 0 },
  "gram-altin": { weightMilligrams: 1000, purityMillesimal: 995, additionalMillesimal: 0 },
};
