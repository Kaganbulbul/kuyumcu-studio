/** Default markup over the base price, in basis points (300 = %3). */
export const defaultMarginBasisPoints = 300;
/** The published price is kept while it stays this close to the target markup (50 = 0,5 puan). */
export const marginBandBasisPoints = 50;
/** Highest markup the panel accepts (2.000 = %20). */
export const marginLimitBasisPoints = 2000;
/** Product groups whose markup the shop sets in the panel. Other groups use the default. */
export const customMarginCategories: readonly string[] = ["Gram altın", "Sarrafiye grubu"];

export function marginFor(category: string, customMarginBasisPoints: number) {
  return customMarginCategories.includes(category) ? customMarginBasisPoints : defaultMarginBasisPoints;
}

export interface PriceInputs {
  weightMilligrams: number;
  purityMillesimal: number;
  additionalMillesimal: number;
  quoteKurusPerGram: number;
  /** Markup over the base price, in basis points. Defaults to %3. */
  marginBasisPoints?: number;
  publishedPriceKurus?: number;
  /** Return to the target price even when the published price is inside the band. */
  recenter?: boolean;
}

export function evaluatePrice({
  weightMilligrams,
  purityMillesimal,
  additionalMillesimal,
  quoteKurusPerGram,
  marginBasisPoints = defaultMarginBasisPoints,
  publishedPriceKurus,
  recenter = false,
}: PriceInputs) {
  const positiveInputs = [weightMilligrams, purityMillesimal, quoteKurusPerGram];
  if (
    positiveInputs.some((value) => !Number.isSafeInteger(value) || value <= 0) ||
    purityMillesimal > 1000 ||
    !Number.isSafeInteger(additionalMillesimal) ||
    additionalMillesimal < 0 ||
    !Number.isSafeInteger(marginBasisPoints) ||
    marginBasisPoints < 0 ||
    marginBasisPoints > marginLimitBasisPoints ||
    (publishedPriceKurus !== undefined &&
      (!Number.isSafeInteger(publishedPriceKurus) || publishedPriceKurus <= 0))
  ) {
    throw new RangeError("Fiyat hesabı girdileri geçersiz.");
  }

  const baseNumerator =
    BigInt(weightMilligrams) *
    (BigInt(purityMillesimal) + BigInt(additionalMillesimal)) *
    BigInt(quoteKurusPerGram);
  // Convert milligrams to grams, millesimal to a coefficient, and basis points to a ratio.
  const denominator = BigInt(1000) * BigInt(1000) * BigInt(10000);
  const target = BigInt(10000 + marginBasisPoints);
  const targetPriceKurus = Number(
    (baseNumerator * target + denominator / BigInt(2)) / denominator,
  );
  if (!Number.isSafeInteger(targetPriceKurus) || targetPriceKurus <= 0) {
    throw new RangeError("Hedef fiyat desteklenen aralığın dışında.");
  }

  if (publishedPriceKurus === undefined) {
    return { action: "initialize", priceKurus: targetPriceKurus } as const;
  }

  const comparablePrice = BigInt(publishedPriceKurus) * denominator;
  const band = BigInt(marginBandBasisPoints);
  if (comparablePrice < baseNumerator * (target - band)) {
    return { action: "increase", priceKurus: targetPriceKurus } as const;
  }
  if (comparablePrice > baseNumerator * (target + band)) {
    return { action: "decrease", priceKurus: targetPriceKurus } as const;
  }
  if (recenter && publishedPriceKurus !== targetPriceKurus) {
    return { action: "refresh", priceKurus: targetPriceKurus } as const;
  }
  return { action: "keep", priceKurus: publishedPriceKurus } as const;
}
