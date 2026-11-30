const quoteUrl = "https://www.ozandoviz.com/goldpagedataredis.php";

export async function fetchHasAltinSalesQuote() {
  const response = await fetch(quoteUrl, {
    method: "POST",
    body: new URLSearchParams({ select: "true" }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    throw new Error(`Ozan Döviz kur isteği başarısız: HTTP ${response.status}`);
  }

  const payload: { data?: { ALTIN?: { code?: unknown; satis?: unknown } } } =
    await response.json();
  const row = payload?.data?.ALTIN;
  if (
    row?.code !== "HAS ALTIN /TL" ||
    typeof row.satis !== "string" ||
    !/^\d+(?:\.\d{1,2})?$/.test(row.satis)
  ) {
    throw new Error("Ozan Döviz has altın satış kuru geçersiz.");
  }

  const [lira, fraction = ""] = row.satis.split(".");
  const quoteKurusPerGram = Number(lira) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(quoteKurusPerGram) || quoteKurusPerGram <= 0) {
    throw new Error("Ozan Döviz has altın satış kuru desteklenen aralığın dışında.");
  }

  return { quoteKurusPerGram, fetchedAt: new Date().toISOString() };
}
