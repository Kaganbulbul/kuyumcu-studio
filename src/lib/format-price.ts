const lira = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });

export function formatPrice(priceKurus: number) {
  return lira.format(priceKurus / 100);
}
