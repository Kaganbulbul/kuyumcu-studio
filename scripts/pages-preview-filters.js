const filters = document.getElementById("filtreler");
const result = document.getElementById("filtre-sonucu");
const buttons = [...filters.querySelectorAll("[data-filter]")];
const articles = [...document.querySelectorAll("article[data-category]")];

filters.hidden = false;
for (const button of buttons) {
  button.addEventListener("click", () => {
    const category = button.dataset.filter;
    for (const item of buttons) item.setAttribute("aria-pressed", String(item === button));
    for (const article of articles) article.hidden = category !== "Tümü" && article.dataset.category !== category;
    result.textContent = `${articles.filter((article) => !article.hidden).length} ürün gösteriliyor`;
  });
}
