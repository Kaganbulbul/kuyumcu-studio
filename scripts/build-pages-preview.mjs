import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { products } from "../src/lib/catalog.ts";
import { categories, categoryTabs } from "../src/lib/categories.ts";
import { demoPricing } from "../src/lib/demo-pricing.ts";
import { formatPrice } from "../src/lib/format-price.ts";
import { formatSpecs } from "../src/lib/format-specs.ts";
import { kvkkDraftNotice, kvkkSections } from "../src/lib/kvkk.ts";
import { fetchHasAltinSalesQuote } from "../src/lib/ozan-doviz.ts";
import { evaluatePrice } from "../src/lib/pricing.ts";

const output = new URL("../out/pages-preview/", import.meta.url);
const source = new URL("../public/tasarim/", import.meta.url);
const variants = new URL("boyut/", source);
const sampleQuoteKurus = 610_000;
const snapshotTime = new Intl.DateTimeFormat("tr-TR", {
  hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul",
});
let quote = null;
if (process.argv.includes("--live-quote")) {
  try {
    quote = await fetchHasAltinSalesQuote();
  } catch {
    console.warn("Satış kuru okunamadı. Görsel demo örnek fiyatlarla derlendi.");
  }
}

const rate = quote?.quoteKurusPerGram ?? sampleQuoteKurus;
const priceNote = quote
  ? `<time class="pagesTime">${snapshotTime.format(new Date(quote.fetchedAt))}</time>`
  : "";

const items = products.map((product) => {
  const pricing = demoPricing[product.id];
  return {
    ...product,
    specs: pricing ? formatSpecs(pricing) : "",
    price: pricing ? formatPrice(evaluatePrice({ ...pricing, quoteKurusPerGram: rate }).priceKurus) : "Fiyat sorunuz.",
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`Merhaba, ${product.name} için fiyat ve stok bilgisi alabilir miyim? (Kuyumcu Studio demo mesajı)`)}`,
  };
});
const productSizes = "(max-width: 1119px) 45vw, 280px";
const productImage = ({ id, name }, root, { sizes = productSizes, alt = `${name}, temsili ürün görseli`, eager = false } = {}) =>
  `<img src="${root}assets/${id}-400.webp" srcset="${root}assets/${id}-240.webp 240w, ${root}assets/${id}-400.webp 400w, ${root}assets/${id}.webp 580w" sizes="${sizes}" alt="${alt}" width="580" height="580" ${eager ? 'fetchpriority="high"' : 'decoding="async" loading="lazy"'}>`;
const whatsAppLink = ({ name, whatsapp }) =>
  `<a class="pagesWhatsApp" href="${whatsapp}" aria-label="${name} için WhatsApp’ı aç">WhatsApp’a geç</a>`;

const cards = items.map((item) => `
  <article class="product" data-category="${item.category}">
    <a class="productImage" href="./urun/${item.id}/" aria-label="${item.name} ürününü incele">${productImage(item, "./")}</a>
    <div class="productContent">
      <p>${item.category}</p><h3><a href="./urun/${item.id}/">${item.name}</a></h3>
      ${item.specs ? `<p class="productSpecs">${item.specs}</p>` : ""}
      <p class="productPrice"><strong>${item.price}</strong></p>
      ${whatsAppLink(item)}
    </div>
  </article>`).join("");
const categoryTiles = categories.map((category) => `
          <a class="categoryTile" href="?kategori=${encodeURIComponent(category)}#koleksiyon" data-tile="${category}"><span class="categoryImage">${productImage(items.find((item) => item.category === category), "./", { sizes: "(max-width: 760px) 30vw, 130px", alt: "" })}</span><span>${category}</span></a>`).join("");
const filters = categoryTabs.map((category) => category || "Tümü")
  .map((item) => `<button type="button" data-filter="${item}" aria-pressed="${item === "Tümü"}">${item}</button>`).join("");

const css = await readFile(new URL("../src/components/storefront.module.css", import.meta.url), "utf8");
const reset = `
* { box-sizing: border-box; }
body, h1, h2, h3, p { margin: 0; }
html { scroll-behavior: smooth; }
a { color: inherit; text-decoration: none; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
[hidden] { display: none !important; }
.heroVisual img, .productImage img, .productBackdrop img, .productPhoto img { position: absolute; inset: 0; width: 100%; height: 100%; }
.filters button:focus-visible { outline-color: #0a4962; }
`;
const pagesCss = await readFile(new URL("./pages-preview.css", import.meta.url), "utf8");
const styles = reset + css + "\n" + pagesCss;
const filtersScript = await readFile(new URL("./pages-preview-filters.js", import.meta.url), "utf8");
const menuScript = await readFile(new URL("./pages-preview-menu.js", import.meta.url), "utf8");

function versionedAsset(name, content) {
  const version = createHash("sha256").update(content).digest("hex").slice(0, 12);
  return `${name}?v=${version}`;
}

const heroSrcset = [480, 800, 1200].map((width) => `./assets/petrol-${width}.webp ${width}w`).join(", ") + ", ./assets/petrol.webp 1500w";
const heroSizes = "(max-width: 760px) 100vw, (max-width: 1320px) 70vw, 915px";

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
const closeIcon = icon('<path d="m5 5 14 14M19 5 5 19"/>');
const searchData = JSON.stringify(items.map(({ id, name, category, material, description, specs, price }) =>
  ({ id, name, category, material, description, specs, price }))).replaceAll("<", "\\u003c");

// Every page shares the header, menu, search and footer. `root` leads back to the site root.
function page({ root, title, description, head = "", scripts = [], main }) {
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="${description}">
  <title>${title}</title>
  <link rel="icon" href="data:,">
  ${head}
  <style>${styles}</style>
  ${[versionedAsset("menu.js", menuScript), ...scripts].map((src) => `<script src="${root}${src}" defer></script>`).join("\n  ")}
</head>
<body>
<div class="preview storefront pagesDemo" data-root="${root}">
  <a class="skip" href="#icerik">İçeriğe geç</a>
  <div class="demoBar">Kuyumcu Studio · Görsel demo</div>
  <header class="header">
    <div class="headerInner">
      <div class="headerTools">
        <button type="button" class="iconButton" data-open="menu" aria-label="Menüyü aç" aria-haspopup="dialog">${icon('<path d="M3 6h18M3 12h18M3 18h18"/>')}</button>
        <button type="button" class="iconButton" data-open="arama" aria-label="Ürün ara" aria-haspopup="dialog">${icon('<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 5 5"/>')}</button>
      </div>
      <a class="wordmark" href="${root}" aria-label="Lâl Kuyumculuk ana sayfa">LÂL<span>KUYUMCULUK</span></a>
      <a class="headerAction" href="${root}#demo">Demo hakkında</a>
    </div>
  </header>
  <dialog class="drawer" id="menu" aria-labelledby="menu-title">
    <div class="drawerBody">
      <div class="drawerTop"><h2 id="menu-title">Koleksiyon</h2><button type="button" class="iconButton" data-close aria-label="Menüyü kapat">${closeIcon}</button></div>
      <nav aria-label="Koleksiyon çeşitleri"><ul class="drawerList">
        ${categoryTabs.map((category) => `<li><a data-category-link href="${root}${category ? `?kategori=${encodeURIComponent(category)}` : ""}#koleksiyon">${category || "Tümü"}</a></li>`).join("")}
      </ul></nav>
      <section aria-labelledby="menu-store">
        <h2 id="menu-store">Mağazamız</h2>
        <h3>Tarihçemiz</h3><p>Mağaza tarihçesi henüz eklenmedi.</p>
        <h3>Konum</h3><p>Mağaza adresi henüz eklenmedi.</p>
        <h3>İletişim</h3><p>İletişim numarası henüz eklenmedi.</p>
      </section>
      <a class="drawerLegal" href="${root}kvkk/">KVKK aydınlatma metni</a>
    </div>
  </dialog>
  <dialog class="searchPanel" id="arama" aria-label="Ürün ara">
    <div class="searchBody">
      <form class="searchTop" role="search">
        <label class="srOnly" for="site-search">Ürün ara</label>
        <input id="site-search" type="search" autocomplete="off" maxlength="80" placeholder="Ürün ara" autofocus>
        <button type="button" class="iconButton" data-close aria-label="Aramayı kapat">${closeIcon}</button>
      </form>
      <p class="searchStatus" role="status">Ürün adı veya çeşidi yaz.</p>
      <ul class="searchResults"></ul>
    </div>
  </dialog>
  <script type="application/json" id="urunler">${searchData}</script>
  <main id="icerik"${main.className ? ` class="${main.className}"` : ""}>${main.html}</main>
  <footer class="footer"><a href="${root}">Lâl Kuyumculuk</a><a href="${root}kvkk/">KVKK</a><span>Kuyumcu Studio · Vitrin önizlemesi</span></footer>
</div>
</body>
</html>
`;
}

const home = page({
  root: "./",
  title: "Lâl Kuyumculuk · Görsel demo",
  description: "Kuyumcu Studio için petrol mavisi vitrin tasarımı ve örnek ürünler.",
  head: `<link rel="preload" as="image" href="./assets/petrol-800.webp" imagesrcset="${heroSrcset}" imagesizes="${heroSizes}" fetchpriority="high">`,
  scripts: [versionedAsset("filters.js", filtersScript)],
  main: { html: `
    <section class="hero" aria-labelledby="hero-title">
      <div class="heroVisual"><img src="./assets/petrol-800.webp" srcset="${heroSrcset}" sizes="${heroSizes}" alt="Petrol mavisi kumaş üzerinde altın bilezikler takan bir el" width="1500" height="1000" fetchpriority="high"></div>
      <div class="heroContent">
        <p class="kicker"><span aria-hidden="true"></span> LÂL KOLEKSİYONU</p>
        <h1 id="hero-title">Altının en<br><em>sade hâli.</em></h1>
        <p class="heroDescription">Bileklikten gram altına, her kategoriden örnek ürünlerin yer aldığı vitrin.</p>
        <a class="primary" href="#koleksiyon">Koleksiyonu keşfet</a>
      </div>
    </section>
    <section id="kategoriler" class="categorySection" aria-labelledby="category-title">
      <div class="collectionInner">
        <h2 id="category-title">Kategorileri keşfet</h2>
        <div class="categoryTiles">${categoryTiles}</div>
      </div>
    </section>
    <section id="koleksiyon" class="collection" aria-labelledby="collection-title">
      <div class="collectionInner">
        <div class="collectionTop"><div class="pagesHeading"><h2 id="collection-title">Koleksiyon</h2>${priceNote}</div>
          <div class="filters" aria-label="Ürün kategorileri" role="group" id="filtreler" hidden>${filters}</div>
        </div>
        <p class="srOnly" id="filtre-sonucu" role="status"></p>
        <div class="products">${cards}</div>
      </div>
    </section>
    <section class="contact" id="demo" aria-labelledby="about-title">
      <div><h2 id="about-title">Kuyumcu vitrini demosu</h2><p>Ürünler, ayar ve gram bilgileri ve fiyatlar temsilidir. WhatsApp düğmesi ürün adıyla hazır mesaj açar. Bu önizlemede alıcıyı sen seçersin.</p></div>
    </section>` },
});

const productPage = (item) => page({
  root: "../../",
  title: `${item.name} · Lâl Kuyumculuk`,
  description: `${item.name}, temsili ${item.category} ürünü.`,
  main: { html: `
    <section class="productHero" aria-label="${item.name} fotoğrafı">
      <div class="productBackdrop" aria-hidden="true">${productImage(item, "../../", { sizes: "240px", alt: "" })}</div>
      <div class="productPhoto">${productImage(item, "../../", { sizes: "(max-width: 760px) 100vw, 760px", eager: true })}</div>
      <a class="scrollCue" href="#aciklama">Ürün açıklaması ${icon('<path d="m5 9 7 7 7-7"/>')}</a>
    </section>
    <section id="aciklama" class="productInfo">
      <nav class="breadcrumb" aria-label="Bulunduğun yer"><a href="../../#koleksiyon">Koleksiyon</a><span aria-hidden="true">/</span><a href="../../?kategori=${encodeURIComponent(item.category)}#koleksiyon">${item.category}</a></nav>
      <div class="detailText">
        <h1>${item.name}</h1>
        <p class="detailMaterial">${item.material}</p>
        ${item.specs ? `<p class="detailSpecs">${item.specs}</p>` : ""}
        <p class="detailPrice">${item.price}</p>
        <p class="detailDescription">${item.description}</p>
        ${whatsAppLink(item)}
        <p class="detailLegal">Yazmadan önce <a href="../../kvkk/">KVKK aydınlatma metnini</a> okuyabilirsin.</p>
      </div>
    </section>` },
});

const kvkk = page({
  root: "../",
  title: "KVKK aydınlatma metni · Lâl Kuyumculuk",
  description: "Lâl Kuyumculuk görsel demosu KVKK aydınlatma metni taslağı.",
  main: { className: "legal", html: `
    <h1>KVKK aydınlatma metni</h1>
    <p class="legalNotice" role="note">${kvkkDraftNotice}</p>
    ${kvkkSections({ legalName: "", address: "", phone: "", email: "" }, "GitHub Pages hizmetini sağlayan GitHub ile paylaşılır").map(({ title, paragraphs = [], items: list = [] }) => `
    <section><h2>${title}</h2>${paragraphs.map((text) => `<p>${text}</p>`).join("")}${list.length ? `<ul>${list.map((text) => `<li>${text}</li>`).join("")}</ul>` : ""}</section>`).join("")}` },
});

async function writePage(path, html) {
  const directory = new URL(`./${path}`, output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL("index.html", directory), html);
}

await mkdir(new URL("./assets/", output), { recursive: true });
await Promise.all([
  writePage("", home),
  writePage("kvkk/", kvkk),
  ...items.map((item) => writePage(`urun/${item.id}/`, productPage(item))),
  writeFile(new URL("./filters.js", output), filtersScript),
  writeFile(new URL("./menu.js", output), menuScript),
  copyFile(new URL("petrol.webp", source), new URL("./assets/petrol.webp", output)),
  ...products.map(({ id }) => copyFile(new URL(`demo-urun/${id}.webp`, source), new URL(`./assets/${id}.webp`, output))),
  ...(await readdir(variants)).map((file) => copyFile(new URL(file, variants), new URL(`./assets/${file}`, output))),
]);
console.log("GitHub Pages görsel önizlemesi out/pages-preview/ altında hazır.");
