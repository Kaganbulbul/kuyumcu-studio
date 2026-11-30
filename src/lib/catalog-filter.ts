import { categories } from "./categories";

type SearchParams = Record<string, string | string[] | undefined>;

export function readCatalogFilter(params: SearchParams) {
  const category = typeof params.kategori === "string" && categories.includes(params.kategori)
    ? params.kategori
    : "";
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  return { category, query };
}

export function catalogHref(category = "", query = "") {
  const params = new URLSearchParams();
  if (category) params.set("kategori", category);
  if (query) params.set("q", query);
  return `/${params.size ? `?${params}` : ""}#koleksiyon`;
}

export function matchesCatalogQuery(fields: string[], query: string) {
  // Ignore accents so "yuzuk" finds "Yüzük".
  const compare = (value: string) => value.toLocaleLowerCase("tr-TR")
    .normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i");
  const text = compare(fields.join(" "));
  return compare(query).split(/\s+/).every((word) => text.includes(word));
}
