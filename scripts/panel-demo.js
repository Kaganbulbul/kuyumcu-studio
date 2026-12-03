const storageKey = "lal-panel-demo-products-v1";
const seed = JSON.parse(document.getElementById("panel-catalog").textContent);
let products = seed;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) products = saved;
} catch { /* The example catalog is still available. */ }

const categoriesKey = "altinyuva-panel-demo-categories-v1";
let categories = JSON.parse(document.getElementById("panel-categories-seed").textContent);
try {
  const saved = JSON.parse(localStorage.getItem(categoriesKey));
  if (Array.isArray(saved) && saved.every((name) => typeof name === "string")) categories = saved;
} catch { /* The starting categories are still available. */ }
const categoryList = document.getElementById("panel-categories");
const categoryForm = document.getElementById("panel-category-form");
const categorySelect = document.querySelector("#panel-product-form select[name=category]");
const foldName = (value) => value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i");

function saveCategories(next) {
  localStorage.setItem(categoriesKey, JSON.stringify(next));
  categories = next;
}

function renderCategories() {
  categorySelect.replaceChildren(...categories.map((name) => new Option(name, name)));
  categoryList.replaceChildren(...categories.map((name) => {
    const used = products.filter((product) => product.category === name).length;
    const row = document.createElement("li");
    row.className = "plainRow";
    const details = document.createElement("div");
    details.className = "listText";
    const title = document.createElement("strong");
    title.textContent = name;
    const count = document.createElement("p");
    count.textContent = used ? `${used} ürün` : "Ürün yok";
    details.append(title, count);
    const actions = document.createElement("div");
    actions.className = "rowActions";
    if (!used) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "secondary";
      remove.textContent = "Sil";
      remove.setAttribute("aria-label", `${name} kategorisini sil`);
      remove.addEventListener("click", () => {
        if (!confirm(`${name} kategorisi silinsin mi?`)) return;
        try {
          saveCategories(categories.filter((item) => item !== name));
          renderCategories();
          feedback("Kategori silindi.", true);
        } catch {
          feedback("Tarayıcı depolaması kapalı. Kategori silinemedi.");
        }
      });
      actions.append(remove);
    }
    row.append(details, actions);
    return row;
  }));
}

const sections = [...document.querySelectorAll("[data-section]")];
const nav = document.querySelector(".nav");
const listView = document.querySelector("[data-product-list]");
const editor = document.querySelector("[data-product-editor]");
const list = document.getElementById("panel-products");
const form = document.getElementById("panel-product-form");
const title = document.getElementById("editor-title");
const notice = document.getElementById("panel-notice");
let editing;

function feedback(message, success = false) {
  notice.textContent = message;
  notice.hidden = !message;
  notice.toggleAttribute("data-ok", success);
}

function showList() {
  editor.hidden = true;
  listView.hidden = false;
  editing = undefined;
}

function navigate(focus = false) {
  const current = sections.find((section) => "#" + section.dataset.section === location.hash) ?? sections[0];
  for (const section of sections) section.hidden = section !== current;
  for (const link of nav.querySelectorAll("a")) {
    if (link.hash === "#" + current.dataset.section) {
      link.setAttribute("aria-current", "page");
      if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = link.offsetLeft - 16;
    } else link.removeAttribute("aria-current");
  }
  showList();
  feedback("");
  if (focus) {
    window.scrollTo(0, 0);
    current.querySelector("h2").focus({ preventScroll: true });
  }
  window.watchImages(current);
}

function edit(product) {
  editing = product;
  form.reset();
  if (product && !categories.includes(product.category)) categorySelect.append(new Option(product.category, product.category));
  title.textContent = product ? "Ürünü düzenle" : "Yeni ürün";
  for (const field of ["name", "category", "material", "description"]) {
    if (product) form.elements.namedItem(field).value = product[field];
  }
  form.elements.namedItem("published").checked = Boolean(product?.published);
  feedback("");
  listView.hidden = true;
  editor.hidden = false;
  title.focus();
}

function render() {
  const published = products.filter((product) => product.published).length;
  document.querySelector("[data-total]").textContent = String(products.length);
  document.querySelector("[data-published]").textContent = String(published);
  document.querySelector("[data-drafts]").textContent = String(products.length - published);
  list.replaceChildren(...products.map((product) => {
    const row = document.createElement("li");
    const picture = document.createElement("span");
    picture.className = "thumb";
    if (product.image) {
      const image = document.createElement("img");
      image.alt = "";
      image.width = image.height = 56;
      if (product.image.startsWith("data:image/jpeg;")) image.src = product.image;
      else if (/^g\/[0-9a-f]{24}\.bin$/.test(product.image)) image.dataset.gizli = product.image;
      picture.append(image);
    }
    const details = document.createElement("div");
    details.className = "listText";
    const name = document.createElement("strong");
    name.textContent = product.name;
    const category = document.createElement("p");
    category.textContent = [product.category, product.material].filter(Boolean).join(" · ");
    const badges = document.createElement("div");
    badges.className = "badges";
    const badge = document.createElement("span");
    badge.textContent = product.published ? "Yayında" : "Taslak";
    badge.toggleAttribute("data-on", product.published);
    badges.append(badge);
    details.append(name, category, badges);
    const actions = document.createElement("div");
    actions.className = "rowActions";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary";
    button.textContent = "Düzenle";
    button.setAttribute("aria-label", product.name + " ürününü düzenle");
    button.addEventListener("click", () => edit(product));
    actions.append(button);
    row.append(picture, details, actions);
    return row;
  }));
  window.watchImages(list);
}

async function resizePhoto(file) {
  if (file.size > 8_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("photo");
  }
  const source = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = source;
  await image.decode();
  const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", .8);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const fields = new FormData(form);
  const name = fields.get("name").trim();
  if (!name) {
    feedback("Ürün adı yaz.");
    return;
  }
  const button = form.querySelector("[type=submit]");
  button.disabled = true;
  const previous = editing;
  let photo = previous?.image ?? "";
  try {
    const file = fields.get("photo");
    if (file.size) photo = await resizePhoto(file);
  } catch {
    feedback("Fotoğraf açılamadı. 8 MB veya daha küçük bir JPEG, PNG ya da WebP seç.");
    button.disabled = false;
    return;
  }
  const item = {
    id: previous?.id ?? crypto.randomUUID(),
    name, category: fields.get("category"), material: fields.get("material").trim(),
    description: fields.get("description").trim(), image: photo, published: fields.has("published"),
  };
  const next = previous ? products.map((product) => product.id === previous.id ? item : product) : [item, ...products];
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    products = next;
    showList();
    render();
    renderCategories();
    listView.querySelector("h2").focus();
    feedback("Ürün bu tarayıcıya kaydedildi.", true);
  } catch {
    feedback("Tarayıcı depolaması dolu veya kapalı. Ürün kaydedilemedi.");
  } finally {
    button.disabled = false;
  }
});

window.addEventListener("hashchange", () => navigate(true));
document.querySelector("[data-new]").addEventListener("click", () => edit());
document.querySelector("[data-cancel]").addEventListener("click", () => {
  showList();
  feedback("");
  listView.querySelector("h2").focus();
});
categoryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const field = categoryForm.elements.namedItem("name");
  const name = field.value.replace(/\s+/g, " ").trim();
  if (!name) return;
  if (categories.some((item) => foldName(item) === foldName(name))) {
    feedback("Bu adla bir kategori zaten var.");
    return;
  }
  try {
    saveCategories([...categories, name]);
    categoryForm.reset();
    renderCategories();
    feedback("Kategori bu tarayıcıya kaydedildi.", true);
  } catch {
    feedback("Tarayıcı depolaması kapalı. Kategori kaydedilemedi.");
  }
});
document.querySelector("[data-lock]").addEventListener("click", () => window.lalDemo.lock());
render();
renderCategories();
navigate();
