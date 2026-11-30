import type { PriceInputs } from "./pricing.ts";

export const demoPricing: Readonly<Record<string, Pick<
  PriceInputs, "weightMilligrams" | "purityMillesimal" | "additionalMillesimal"
>>> = {
  "ince-halka": { weightMilligrams: 7000, purityMillesimal: 916, additionalMillesimal: 300 },
  isik: { weightMilligrams: 5000, purityMillesimal: 585, additionalMillesimal: 300 },
};
