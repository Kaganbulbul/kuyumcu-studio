const root = document.querySelector("[data-root]").dataset.root;
const products = JSON.parse(document.getElementById("urunler").textContent);
const search = document.getElementById("arama");
const input = search.querySelector("input");
const status = search.querySelector(".searchStatus");
const list = search.querySelector(".searchResults");
const suggestions = search.querySelector(".searchSuggestions");

// Ignore accents so "yuzuk" finds "Yüzük".
const fold = (value) => value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i");

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderResults() {
  const words = fold(input.value.trim()).split(/\s+/).filter(Boolean);
  const found = words.length ? products.filter(({ name, category, material, description }) => {
    const text = fold([name, category, material, description].join(" "));
    return words.every((word) => text.includes(word));
  }) : [];
  status.textContent = !words.length ? "Ürün adı veya çeşidi yaz."
    : found.length ? `${found.length} ürün bulundu` : "Aramana uygun ürün bulunamadı.";
  suggestions.hidden = !words.length || found.length > 0;
  list.replaceChildren(...found.map(({ id, name, category, specs, price, image: photo }) => {
    const item = element("li");
    const link = element("a");
    link.href = `${root}urun/${id}/`;
    const thumb = element("span", "", "searchThumb");
    const image = element("img");
    if (photo) image.dataset.gizli = photo;
    image.alt = "";
    thumb.append(image);
    const text = element("span");
    text.append(element("strong", name), element("small", [category, specs].filter(Boolean).join(" · ")));
    link.append(thumb, text, element("span", price, "searchPrice"));
    item.append(link);
    return item;
  }));
  window.watchImages(list);
}

for (const button of document.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => document.getElementById(button.dataset.open).showModal());
}
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || event.target.closest("[data-close], [data-category-link]")) dialog.close();
  });
}
input.addEventListener("input", renderResults);
// Enter lists every matching product in the collection instead of opening the first one.
search.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const term = input.value.trim();
  if (!term) return;
  search.close();
  if (window.showSearch) window.showSearch(term);
  // Static demo page, not a Next.js route.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  else location.href = `${root}?q=${encodeURIComponent(term)}#koleksiyon`;
});
search.addEventListener("close", () => {
  input.value = "";
  renderResults();
});
