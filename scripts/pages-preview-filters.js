const filters = document.getElementById("filtreler");
const result = document.getElementById("filtre-sonucu");
const searchSummary = document.getElementById("arama-sonucu");
const searchEmpty = document.getElementById("arama-onerileri");
const buttons = [...filters.querySelectorAll("[data-filter]")];
const articles = [...document.querySelectorAll("article[data-category]")];
const searchText = new Map(products.map(({ id, name, category, material, description }) => [id, fold([name, category, material, description].join(" "))]));

function announce() {
  result.textContent = `${articles.filter((article) => !article.hidden).length} ürün gösteriliyor`;
}

function press(category) {
  for (const item of buttons) item.setAttribute("aria-pressed", String(item.dataset.filter === category));
  const active = buttons.find((item) => item.dataset.filter === category);
  filters.scrollLeft = active.offsetLeft - (filters.clientWidth - active.offsetWidth) / 2;
}

// Each choice gets its own history entry, so the back button returns to the previous one.
function remember(search) {
  if (location.search !== search) history.pushState(null, "", search || location.pathname);
}

function show(category, push = false) {
  press(category);
  searchSummary.hidden = true;
  searchEmpty.hidden = true;
  for (const article of articles) article.hidden = category !== "Tümü" && article.dataset.category !== category;
  announce();
  if (push) remember(category === "Tümü" ? "" : `?kategori=${encodeURIComponent(category)}`);
}

// A search for a category name opens that category. Other searches list every matching product.
function showSearch(term, push = true) {
  const named = buttons.find((button) => button.dataset.filter !== "Tümü" && fold(button.dataset.filter) === fold(term));
  if (named) {
    show(named.dataset.filter, push);
  } else {
    const words = fold(term).split(/\s+/).filter(Boolean);
    press("Tümü");
    for (const article of articles) {
      const text = searchText.get(article.dataset.id) ?? "";
      article.hidden = !words.every((word) => text.includes(word));
    }
    const count = articles.filter((article) => !article.hidden).length;
    searchSummary.querySelector("p").textContent = count ? `${count} ürün · “${term}”` : `“${term}” için sonuç yok`;
    searchSummary.hidden = false;
    searchEmpty.hidden = count > 0;
    announce();
    if (push) remember(`?q=${encodeURIComponent(term)}`);
  }
  document.getElementById("koleksiyon").scrollIntoView();
}
window.showSearch = showSearch;

function showFromAddress() {
  const params = new URLSearchParams(location.search);
  const requested = params.get("kategori");
  if (buttons.some((button) => button.dataset.filter === requested)) show(requested);
  else if (params.get("q")?.trim()) showSearch(params.get("q").trim(), false);
  else show("Tümü");
}

filters.hidden = false;
for (const button of buttons) button.addEventListener("click", () => show(button.dataset.filter, true));

for (const link of document.querySelectorAll("[data-clear-search]")) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    show("Tümü", true);
  });
}

if (location.search) showFromAddress();
window.addEventListener("popstate", showFromAddress);

for (const tile of document.querySelectorAll("[data-tile]")) {
  tile.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    show(tile.dataset.tile, true);
    document.getElementById("koleksiyon").scrollIntoView();
  });
}
