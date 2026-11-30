import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { products } from "../src/lib/catalog.ts";
import { categories } from "../src/lib/categories.ts";
import { demoPricing } from "../src/lib/demo-pricing.ts";
import { formatPrice } from "../src/lib/format-price.ts";
import { formatSpecs } from "../src/lib/format-specs.ts";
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

const cards = products.map(({ id, name, category }) => {
  const pricing = demoPricing[id];
  const specs = pricing ? formatSpecs(pricing) : "";
  const price = pricing
    ? formatPrice(evaluatePrice({ ...pricing, quoteKurusPerGram: rate }).priceKurus)
    : null;
  const message = encodeURIComponent(`Merhaba, ${name} için fiyat ve stok bilgisi alabilir miyim? (Kuyumcu Studio demo mesajı)`);
  return `
  <article class="product" data-category="${category}">
    <div class="productImage">
      <img src="./assets/${id}-400.webp" srcset="./assets/${id}-240.webp 240w, ./assets/${id}-400.webp 400w, ./assets/${id}.webp 580w" sizes="(max-width: 1119px) 45vw, 280px" alt="${name}, temsili ürün görseli" width="580" height="580" decoding="async" loading="lazy">
    </div>
    <div class="productContent">
      <p>${category}</p><h3>${name}</h3>
      ${specs ? `<p class="productSpecs">${specs}</p>` : ""}
      ${price ? `<p class="productPrice">Demo fiyatı: <strong>${price}</strong></p>` : '<p class="productPrice">Fiyat sorunuz.</p>'}
      <a class="pagesWhatsApp" href="https://wa.me/?text=${message}" aria-label="${name} için WhatsApp’ı aç">WhatsApp’a geç</a>
    </div>
  </article>`;
}).join("");
const filters = ["Tümü", ...categories.filter((category) => products.some((product) => product.category === category))]
  .map((item) => `<button type="button" data-filter="${item}" aria-pressed="${item === "Tümü"}">${item}</button>`).join("");

const css = await readFile(new URL("../src/components/storefront.module.css", import.meta.url), "utf8");
const reset = `
* { box-sizing: border-box; }
body, h1, h2, h3, p { margin: 0; }
a { color: inherit; text-decoration: none; }
[hidden] { display: none !important; }
.heroVisual img, .productImage img { position: absolute; inset: 0; width: 100%; height: 100%; }
.filters button:focus-visible { outline-color: #0a4962; }
`;
const pagesCss = await readFile(new URL("./pages-preview.css", import.meta.url), "utf8");
const styles = reset + css + "\n" + pagesCss;
const filtersScript = await readFile(new URL("./pages-preview-filters.js", import.meta.url), "utf8");

function versionedAsset(name, content) {
  const version = createHash("sha256").update(content).digest("hex").slice(0, 12);
  return `./${name}?v=${version}`;
}

const heroSrcset = [480, 800, 1200].map((width) => `./assets/petrol-${width}.webp ${width}w`).join(", ") + ", ./assets/petrol.webp 1500w";
const heroSizes = "(max-width: 760px) 100vw, (max-width: 1320px) 70vw, 915px";

const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="Kuyumcu Studio için petrol mavisi vitrin tasarımı ve örnek ürünler.">
  <title>Lâl Kuyumculuk · Görsel demo</title>
  <link rel="icon" href="data:,">
  <link rel="preload" as="image" href="./assets/petrol-800.webp" imagesrcset="${heroSrcset}" imagesizes="${heroSizes}" fetchpriority="high">
  <style>${styles}</style>
  <script src="${versionedAsset("filters.js", filtersScript)}" defer></script>
</head>
<body>
<div class="preview storefront pagesDemo">
  <a class="skip" href="#icerik">İçeriğe geç</a>
  <div class="demoBar">Kuyumcu Studio · Görsel demo</div>
  <header class="header">
    <div class="headerInner">
      <a class="wordmark" href="./" aria-label="Lâl Kuyumculuk ana sayfa">LÂL<span>KUYUMCULUK</span></a>
      <nav class="mainNav" aria-label="Ana menü"><a href="#koleksiyon">Koleksiyon</a><a href="#demo">Demo hakkında</a></nav>
    </div>
  </header>
  <main id="icerik">
    <section class="hero" aria-labelledby="hero-title">
      <div class="heroVisual"><img src="./assets/petrol-800.webp" srcset="${heroSrcset}" sizes="${heroSizes}" alt="Petrol mavisi kumaş üzerinde altın bilezikler takan bir el" width="1500" height="1000" fetchpriority="high"></div>
      <div class="heroContent">
        <p class="kicker"><span aria-hidden="true"></span> LÂL KOLEKSİYONU</p>
        <h1 id="hero-title">Altının en<br><em>sade hâli.</em></h1>
        <p class="heroDescription">Bileklikten gram altına, her kategoriden örnek ürünlerin yer aldığı vitrin.</p>
        <a class="primary" href="#koleksiyon">Koleksiyonu keşfet</a>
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
    </section>
  </main>
  <footer class="footer"><a href="./">Lâl Kuyumculuk</a><span>Kuyumcu Studio · Vitrin önizlemesi</span></footer>
</div>
</body>
</html>
`;

await mkdir(new URL("./assets/", output), { recursive: true });
await Promise.all([
  writeFile(new URL("./index.html", output), html),
  writeFile(new URL("./filters.js", output), filtersScript),
  copyFile(new URL("petrol.webp", source), new URL("./assets/petrol.webp", output)),
  ...products.map(({ id }) => copyFile(new URL(`demo-urun/${id}.webp`, source), new URL(`./assets/${id}.webp`, output))),
  ...(await readdir(variants)).map((file) => copyFile(new URL(file, variants), new URL(`./assets/${file}`, output))),
]);
console.log("GitHub Pages görsel önizlemesi out/pages-preview/ altında hazır.");
