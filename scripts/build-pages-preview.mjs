import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";

const output = new URL("../out/pages-preview/", import.meta.url);
const source = new URL("../public/tasarim/", import.meta.url);
const productList = [
  { id: "ince-halka", name: "İnce Halka", category: "Yüzük" },
  { id: "isik", name: "Işık", category: "Kolye" },
  { id: "dugum", name: "Düğüm", category: "Bilezik" },
  { id: "denge", name: "Denge", category: "Küpe" },
];
const cards = productList.map(({ id, name, category }) => `
  <article class="product" data-category="${category}">
    <div class="productImage">
      <img src="./assets/${id}.webp" alt="${name}, temsili ürün görseli" width="580" height="580" loading="lazy">
    </div>
    <div class="productContent"><p>${category}</p><h3>${name}</h3></div>
  </article>`).join("");
const filters = ["Tümü", ...productList.map(({ category }) => category)]
  .map((item) => `<button type="button" data-filter="${item}" aria-pressed="${item === "Tümü"}">${item}</button>`).join("");

const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="Kuyumcu Studio için petrol mavisi vitrin tasarımı ve örnek ürünler.">
  <title>Lâl Kuyumculuk · Görsel demo</title>
  <link rel="stylesheet" href="./styles.css">
  <script src="./filters.js" defer></script>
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
      <div class="heroVisual"><img src="./assets/petrol.webp" alt="Petrol mavisi kumaş üzerinde altın bilezikler takan bir el" width="1500" height="1000" fetchpriority="high"></div>
      <div class="heroContent">
        <p class="kicker"><span aria-hidden="true"></span> LÂL KOLEKSİYONU</p>
        <h1 id="hero-title">Altının en<br><em>sade hâli.</em></h1>
        <p class="heroDescription">Sade halkalar, ince kolyeler ve altın bileziklerden oluşan örnek vitrin.</p>
        <a class="primary" href="#koleksiyon">Koleksiyonu keşfet</a>
      </div>
    </section>
    <section id="koleksiyon" class="collection" aria-labelledby="collection-title">
      <div class="collectionInner">
        <div class="collectionTop"><h2 id="collection-title">Koleksiyon</h2>
          <div class="filters" aria-label="Ürün kategorileri" role="group" id="filtreler" hidden>${filters}</div>
        </div>
        <p class="srOnly" id="filtre-sonucu" role="status"></p>
        <div class="products">${cards}</div>
      </div>
    </section>
    <section class="contact" id="demo" aria-labelledby="about-title">
      <div><h2 id="about-title">Kuyumcu vitrini demosu</h2><p>Bu sayfa tasarımı ve kategori filtresini gösterir. Ürünler temsilidir.</p></div>
    </section>
  </main>
  <footer class="footer"><a href="./">Lâl Kuyumculuk</a><span>Kuyumcu Studio · Vitrin önizlemesi</span></footer>
</div>
</body>
</html>
`;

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
await mkdir(new URL("./assets/", output), { recursive: true });
await Promise.all([
  writeFile(new URL("./index.html", output), html),
  writeFile(new URL("./styles.css", output), reset + css + "\n" + pagesCss),
  copyFile(new URL("./pages-preview-filters.js", import.meta.url), new URL("./filters.js", output)),
  copyFile(new URL("petrol.webp", source), new URL("./assets/petrol.webp", output)),
  ...productList.map(({ id }) => copyFile(new URL(`demo-urun/${id}.webp`, source), new URL(`./assets/${id}.webp`, output))),
]);
console.log("GitHub Pages görsel önizlemesi out/pages-preview/ altında hazır.");
