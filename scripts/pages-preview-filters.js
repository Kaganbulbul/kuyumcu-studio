const filters = document.getElementById("filtreler");
const result = document.getElementById("filtre-sonucu");
const buttons = [...filters.querySelectorAll("[data-filter]")];
const articles = [...document.querySelectorAll("article[data-category]")];

function show(category) {
  for (const item of buttons) item.setAttribute("aria-pressed", String(item.dataset.filter === category));
  for (const article of articles) article.hidden = category !== "Tümü" && article.dataset.category !== category;
  result.textContent = `${articles.filter((article) => !article.hidden).length} ürün gösteriliyor`;
}

filters.hidden = false;
for (const button of buttons) {
  button.addEventListener("click", () => {
    const category = button.dataset.filter;
    show(category);
    history.replaceState(null, "", category === "Tümü" ? location.pathname : `?kategori=${encodeURIComponent(category)}`);
  });
}

const requested = new URLSearchParams(location.search).get("kategori");
if (buttons.some((button) => button.dataset.filter === requested)) show(requested);
