export interface PriceInputs {
  weightMilligrams: number;
  purityMillesimal: number;
  additionalMillesimal: number;
  quoteKurusPerGram: number;
  publishedPriceKurus?: number;
  /** Return to the target price even when the published price is inside the band. */
  recenter?: boolean;
}

export function evaluatePrice({
  weightMilligrams,
  purityMillesimal,
  additionalMillesimal,
  quoteKurusPerGram,
  publishedPriceKurus,
  recenter = false,
}: PriceInputs) {
  const positiveInputs = [weightMilligrams, purityMillesimal, quoteKurusPerGram];
  if (
    positiveInputs.some((value) => !Number.isSafeInteger(value) || value <= 0) ||
    purityMillesimal > 1000 ||
    !Number.isSafeInteger(additionalMillesimal) ||
    additionalMillesimal < 0 ||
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
  const targetPriceKurus = Number(
    (baseNumerator * BigInt(10300) + denominator / BigInt(2)) / denominator,
  );
  if (!Number.isSafeInteger(targetPriceKurus) || targetPriceKurus <= 0) {
    throw new RangeError("Hedef fiyat desteklenen aralığın dışında.");
  }

  if (publishedPriceKurus === undefined) {
    return { action: "initialize", priceKurus: targetPriceKurus } as const;
  }

  const comparablePrice = BigInt(publishedPriceKurus) * denominator;
  if (comparablePrice < baseNumerator * BigInt(10250)) {
    return { action: "increase", priceKurus: targetPriceKurus } as const;
  }
  if (comparablePrice > baseNumerator * BigInt(10350)) {
    return { action: "decrease", priceKurus: targetPriceKurus } as const;
  }
  if (recenter && publishedPriceKurus !== targetPriceKurus) {
    return { action: "refresh", priceKurus: targetPriceKurus } as const;
  }
  return { action: "keep", priceKurus: publishedPriceKurus } as const;
}
