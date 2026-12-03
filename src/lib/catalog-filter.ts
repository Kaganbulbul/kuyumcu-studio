type SearchParams = Record<string, string | string[] | undefined>;

export function readCatalogFilter(params: SearchParams, categories: string[]) {
  let category = typeof params.kategori === "string" && categories.includes(params.kategori)
    ? params.kategori
    : "";
  let query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  // Searching for a category name lists that whole category.
  const named = !category && query ? categoryNamed(categories, query) : undefined;
  if (named) {
    category = named;
    query = "";
  }
  return { category, query };
}

export function categoryNamed(categories: string[], query: string) {
  return categories.find((name) => foldText(name) === foldText(query.trim()));
}

export function catalogHref(category = "", query = "") {
  const params = new URLSearchParams();
  if (category) params.set("kategori", category);
  if (query) params.set("q", query);
  return `/${params.size ? `?${params}` : ""}#koleksiyon`;
}

// Ignore accents so "yuzuk" finds "Yüzük".
export function foldText(value: string) {
  return value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i");
}

export function matchesCatalogQuery(fields: string[], query: string) {
  const text = foldText(fields.join(" "));
  return foldText(query).split(/\s+/).every((word) => text.includes(word));
}
