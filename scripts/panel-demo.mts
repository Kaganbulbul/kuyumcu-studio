import { readFileSync } from "node:fs";
import sharp from "sharp";
import { products, store } from "../src/lib/catalog.ts";

const html = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

const sections = [
  ["ozet", "Özet"], ["urunler", "Ürünler"], ["kategoriler", "Kategoriler"], ["cok-satanlar", "Çok satanlar"],
  ["talepler", "Talepler"], ["kampanya", "Kampanya"], ["vitrin", "Ana sayfa"],
  ["whatsapp", "WhatsApp yanıtları"], ["magaza", "Mağaza bilgileri"], ["fiyat", "Kur ve fiyat"],
];

const previews = [
  ["cok-satanlar", "Çok satanlar", "Vitrinde öne çıkacak ürünlerin sırası", "1. Düğüm · 2. Söz"],
  ["talepler", "Talepler", "WhatsApp üzerinden gelen mağaza talepleri", "Bu demoda kayıtlı talep yok."],
  ["kampanya", "Kampanya", "Kampanya şeridi", "Örnek duyuru: Koleksiyonu keşfedin."],
  ["vitrin", "Ana sayfa", "Vitrin başlığı", "Altının en sade hâli."],
  ["whatsapp", "WhatsApp yanıtları", "Örnek hazır soru", "Ürün mağazada var mı?"],
  ["magaza", "Mağaza bilgileri", "Mağaza adı", store.fullName],
  ["fiyat", "Kur ve fiyat", "Altın kuru ve fiyat geçmişi", "Bu demoda canlı kur verisi kullanılmaz."],
];

export async function panelDemo(seal: (bytes: Buffer) => string, categories: string[]) {
  const sampleIds = ["gram-altin", "dugum", "denge", "soz-alyans"];
  const catalog = await Promise.all(products.filter((product) => sampleIds.includes(product.id)).map(async (product) => {
    const photo = await sharp(readFileSync(new URL(`../public/tasarim/demo-urun/${product.id}.webp`, import.meta.url)))
      .resize(240, 240, { fit: "inside", withoutEnlargement: true }).webp({ quality: 74 }).toBuffer();
    return { ...product, image: seal(photo), published: product.id !== "denge" };
  }));
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Mağaza paneli · ${html(store.fullName)}</title>
  <link rel="icon" href="data:,">
  <style>
    :root { --font-cormorant: "Cormorant"; --font-montserrat: "Montserrat"; }
    * { box-sizing: border-box; }
    body, h1, h2, p { margin: 0; }
    a { color: inherit; text-decoration: none; }
    [hidden] { display: none !important; }
    ${read("../src/app/panel/panel.module.css")}
    .panel .nav a:focus-visible { outline-offset: -3px; }
    .workspaceNotice { padding: 12px 16px; border: 1px solid var(--line); border-radius: var(--radius); background: #fff; }
    .panel .workspaceNotice { color: var(--muted); font-size: .9rem; }
    .panel .hint + .list { margin-top: 16px; }
  </style>
</head>
<body class="panel">
  <header class="top">
    <div><p>Kuyumcu Studio · Demo</p><h1>Mağaza paneli</h1></div>
    <div class="topActions"><a class="secondary" href="../">Vitrini aç</a><button type="button" class="secondary" data-lock>Demoyu kilitle</button></div>
  </header>
  <div class="layout">
    <nav class="nav" aria-label="Panel bölümleri">${sections.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("")}</nav>
    <main class="main">
      <p class="workspaceNotice">Bu demo örnek ürünlerle çalışır. Ürün kayıtları bu tarayıcıda saklanır. Vitrin yayını ve mağaza kayıtları ayrıdır.</p>
      <p class="notice" id="panel-notice" role="status" hidden></p>
      <section class="card" data-section="ozet">
        <h2 tabindex="-1">Özet</h2>
        <dl class="facts"><div><dt>Örnek ürün</dt><dd data-total></dd></div><div><dt>Yayında</dt><dd data-published></dd></div><div><dt>Taslak</dt><dd data-drafts></dd></div></dl>
        <div class="quick"><a href="#urunler">Ürünleri düzenle</a><a href="#vitrin">Ana sayfayı incele</a></div>
      </section>
      <section class="card" data-section="urunler" hidden>
        <div data-product-list>
          <div class="cardTop"><h2 tabindex="-1">Ürünler</h2><button class="primary" type="button" data-new>Yeni ürün</button></div>
          <p class="hint">Örnek ürün açabilir veya yeni bir ürün kaydedebilirsin.</p>
          <ul class="list" id="panel-products"></ul>
        </div>
        <div data-product-editor hidden>
          <button class="secondary" type="button" data-cancel>Ürünlere dön</button>
          <h2 tabindex="-1" id="editor-title">Ürünü düzenle</h2>
          <form id="panel-product-form" class="form">
            <div class="columns">
              <label>Ürün adı<input name="name" required maxlength="80"></label>
              <label>Kategori<select name="category" required></select></label>
            </div>
            <label>Detaylı isim<input name="material" maxlength="80"></label>
            <label>Açıklama<textarea name="description" rows="3" maxlength="600"></textarea></label>
            <label>Fotoğraf<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-hint"></label>
            <p id="photo-hint" class="hint">Bir adet JPEG, PNG veya WebP. En fazla 8 MB.</p>
            <label class="check"><input type="checkbox" name="published">Demo listesinde yayımla</label>
            <button class="primary" type="submit">Ürünü kaydet</button>
          </form>
        </div>
      </section>
      <section class="card" data-section="kategoriler" hidden>
        <h2 tabindex="-1">Kategoriler</h2>
        <p class="hint">Vitrindeki ürün grupları bu sırayla görünür. “Tümü” her zaman ilk sıradadır. İçinde ürün olan kategori silinemez.</p>
        <ul class="list" id="panel-categories"></ul>
        <form id="panel-category-form" class="form">
          <label>Yeni kategori adı<input name="name" required maxlength="40" placeholder="Örneğin Halhal"></label>
          <button class="primary" type="submit">Kategori ekle</button>
        </form>
      </section>
      ${previews.map(([id, title, label, value]) => `<section class="card" data-section="${id}" hidden><h2 tabindex="-1">${title}</h2><dl class="facts"><div><dt>${label}</dt><dd>${value}</dd></div></dl></section>`).join("")}
    </main>
  </div>
  <script type="application/json" id="panel-catalog">${JSON.stringify(catalog).replaceAll("<", "\\u003c")}</script>
  <script type="application/json" id="panel-categories-seed">${JSON.stringify(categories).replaceAll("<", "\\u003c")}</script>
  <script type="text/plain" data-demo-script>{
    ${read("./panel-demo.js")}
  }</script>
</body>
</html>`;
}
