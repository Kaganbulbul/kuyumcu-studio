// Yerel panelde hazırlanan vitrini şifreleyip demo-korumali/ klasörüne yazar.
// Parola .data/demo-parola dosyasındadır. Git'e yalnızca şifreli dosyalar girer.
import { createCipheriv, createHmac, pbkdf2Sync, randomBytes, randomInt } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
import { products as demoProducts, store } from "../src/lib/catalog.ts";
import {
  getProductPhoto, getQuoteStatus, getShopSettings, getSiteContent, getSiteImage, listBestSellers, listCatalogProducts,
  listCategories, type CatalogProduct,
} from "../src/lib/catalog-store.ts";
import { categoryTabs } from "../src/lib/categories.ts";
import { formatPrice } from "../src/lib/format-price.ts";
import { formatSpecs } from "../src/lib/format-specs.ts";
import { kvkkDraftNotice, kvkkSections } from "../src/lib/kvkk.ts";
import { campaignIcons, campaignTextColor, fillReply, isCampaignLive } from "../src/lib/site-content.ts";
import { clockIconPath, instagramHref, mapsHref } from "../src/lib/shop-links.ts";
import { panelDemo } from "./panel-demo.mts";

const output = new URL("../demo-korumali/", import.meta.url);
const data = new URL("../.data/", import.meta.url);
const iterations = 600_000;

function secret(name: string, create: () => string) {
  const file = new URL(name, data);
  if (!existsSync(file)) writeFileSync(file, create() + "\n", { mode: 0o600 });
  return readFileSync(file, "utf8").trim();
}
const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
const group = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join("");
// 16 random characters, about 79 bits: the encrypted files are public, so guessing must stay hopeless.
const password = secret("demo-parola", () => ["lal", group(), group(), group(), group()].join("-"));
const salt = Buffer.from(secret("demo-tuz", () => randomBytes(16).toString("base64")), "base64");
const key = pbkdf2Sync(password, salt, iterations, 32, "sha256");
const nameKey = createHmac("sha256", key).update("dosya adı").digest();

const written = new Set<string>();
mkdirSync(new URL("g/", output), { recursive: true });
// The name depends on the content, so unchanged photos keep their file between builds.
function seal(content: Buffer) {
  const path = `g/${createHmac("sha256", nameKey).update(content).digest("hex").slice(0, 24)}.bin`;
  written.add(path);
  const file = new URL(path, output);
  if (!existsSync(file)) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    writeFileSync(file, Buffer.concat([iv, cipher.update(content), cipher.final(), cipher.getAuthTag()]));
  }
  return path;
}
const html = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const json = (value: unknown) => JSON.stringify(value).replaceAll("<", "\\u003c");
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

const settings = await getShopSettings();
const content = await getSiteContent();
const catalog = await listCatalogProducts();
const categories = await listCategories();
const brand = html(store.fullName);
// Categories that have products, offered when a search finds nothing.
const suggestionCategories = categories.filter((category) => catalog.some((product) => product.category === category)).slice(0, 6);

async function photoSet(product: CatalogProduct) {
  const originals = (await Promise.all(product.photoIds.map(async (photoId) =>
    (await getProductPhoto(product.id, { photoId, small: false, includeDraft: false }))?.bytes)))
    .filter((bytes) => bytes !== undefined);
  if (!originals.length && demoProducts.some((item) => item.id === product.id)) {
    originals.push(readFileSync(new URL(`../public/tasarim/demo-urun/${product.id}.webp`, import.meta.url)));
  }
  const photos = [];
  for (const bytes of originals) {
    const sized = (width: number, quality: number) => sharp(bytes).resize(width, width, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toBuffer();
    photos.push({
      full: seal(await sized(1100, 80)),
      mobile: seal(await sized(780, 76)),
      small: seal(await sized(480, 76)),
    });
  }
  return photos;
}
type Item = CatalogProduct & { photos: Awaited<ReturnType<typeof photoSet>>; specs: string; price: string };
const items: Item[] = [];
for (const product of catalog) {
  items.push({
    ...product, photos: await photoSet(product), specs: formatSpecs(product),
    price: product.priceKurus === null ? "Fiyat sorunuz." : formatPrice(product.priceKurus),
  });
}
const heroBytes = content.hero.imageId === null ? undefined : (await getSiteImage(content.hero.imageId))?.bytes;
const heroSource = heroBytes ?? readFileSync(new URL("../public/tasarim/antrasit.webp", import.meta.url));
const hero = {
  full: seal(await sharp(heroSource).resize(1400, 1400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 74 }).toBuffer()),
  mobile: seal(await sharp(heroSource).resize(820, 820, { fit: "inside", withoutEnlargement: true }).webp({ quality: 74 }).toBuffer()),
};
type ResponsivePhoto = Pick<typeof hero, "full" | "mobile">;

const image = (path: string | undefined, alt: string) => path
  ? `<img data-gizli="${path}" alt="${html(alt)}" width="480" height="480">` : "";
const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
const pinIcon = icon('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.4"/>');
const instagramIcon = icon('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/>');
const closeIcon = icon('<path d="m5 5 14 14M19 5 5 19"/>');
const left = icon('<path d="m15 5-7 7 7 7"/>');
const right = icon('<path d="m9 5 7 7-7 7"/>');

function card(item: Item, root: string) {
  const extra = item.photos.slice(1, 4).map((photo) => photo.small);
  return `
  <article class="product" data-category="${html(item.category)}" data-id="${item.id}">
    <a class="productImage" href="${root}urun/${item.id}/" aria-label="${html(item.name)} ürününü incele"><span class="frames" data-extra="${html(JSON.stringify(extra))}"><span class="frame" data-shown>${image(item.photos[0]?.small, item.name)}</span><span class="frameDots" aria-hidden="true">${extra.length ? "<i data-on></i>" + "<i></i>".repeat(extra.length) : ""}</span></span></a>
    <div class="productContent">
      <p>${html([item.category, item.material].filter(Boolean).join(" · "))}</p><h3><a href="${root}urun/${item.id}/">${html(item.name)}</a></h3>
      ${item.specs ? `<p class="productSpecs">${item.specs}</p>` : ""}
      <p class="productPrice"><strong>${item.price}</strong></p>
      <a class="productAction" href="${root}urun/${item.id}/">Ürünü incele</a>
    </div>
  </article>`;
}

// Same font files as the Next.js app. The lock screen decrypts and registers them.
const fonts = [
  { family: "Cormorant", style: "normal", file: "cormorant.woff2" },
  { family: "Cormorant", style: "italic", file: "cormorant-italic.woff2" },
  { family: "Montserrat", style: "normal", file: "montserrat.woff2" },
].map(({ file, ...font }) => ({ ...font, path: seal(readFileSync(new URL(`../src/fonts/${file}`, import.meta.url))) }));

const reset = `
:root { --font-cormorant: "Cormorant"; --font-montserrat: "Montserrat"; }
* { box-sizing: border-box; }
body, h1, h2, h3, p { margin: 0; }
html { scroll-behavior: smooth; }
a { color: inherit; text-decoration: none; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
[hidden] { display: none !important; }
.heroVisual img, .productImage img, .galleryItem img { position: absolute; inset: 0; width: 100%; height: 100%; }
img[data-gizli]:not([src]) { visibility: hidden; }
.lockButton { min-height: 44px; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-decoration: underline; text-underline-offset: 3px; }
`;
const styles = reset + read("../src/components/storefront.module.css") + read("./pages-preview.css");
const plainScript = (path: string) => stripTypeScriptTypes(read(path))
  .replace(/^import[\s\S]*?from "[^"]+";$/gm, "").replace(/^export /gm, "");
const chatScript = [
  plainScript("../src/lib/chat-engine.ts"), plainScript("../src/lib/chat-widget.ts"),
  read("./demo-chat.js"),
].join("\n");
const pageScript = read("./demo-page.js") + "\n" + read("./pages-preview-menu.js");
const filtersScript = read("./pages-preview-filters.js");
const chatData = json({
  whatsapp: settings.whatsapp,
  data: {
    greeting: content.assistant.greeting, fallback: content.assistant.fallback, categories,
    replies: content.assistant.replies.map((reply) => ({ ...reply, answer: fillReply(reply.answer, settings) })),
    products: items.map((item) => ({
      id: item.id, name: item.name, category: item.category, material: item.material, specs: item.specs, href: "",
      price: item.priceKurus === null ? "mağazaya sorunuz" : item.price, priceKurus: item.priceKurus, image: item.photos[0]?.small ?? "",
    })),
  },
});
const searchData = json(items.map((item) => ({
  id: item.id, name: item.name, category: item.category, material: item.material, description: item.description,
  specs: item.specs, price: item.price, image: item.photos[0]?.small ?? "",
})));

function campaignBar(root: string) {
  const { campaign } = content;
  if (!isCampaignLive(campaign)) return "";
  const href = campaign.target === "koleksiyon" ? `${root}#koleksiyon` : campaign.target === "cok-satanlar" ? `${root}#cok-satanlar`
    : campaign.target.startsWith("kategori:") ? `${root}?kategori=${encodeURIComponent(campaign.target.slice(9))}#koleksiyon` : "";
  const text = `<span data-text>${html(campaign.messages[0])}</span>`;
  const many = campaign.messages.length > 1;
  return `<aside class="campaign" aria-label="Kampanya" data-messages="${html(JSON.stringify(campaign.messages))}" style="background:${campaign.color};color:${campaignTextColor(campaign.color)}">
    ${many ? `<button type="button" class="campaignArrow" data-step="-1" aria-label="Önceki duyuru">${left}</button>` : ""}
    <p>${campaignIcons[campaign.icon] ? icon(`<path d="${campaignIcons[campaign.icon].path}"/>`) : ""}${href ? `<a href="${href}">${text}</a>` : text}</p>
    ${many ? `<button type="button" class="campaignArrow" data-step="1" aria-label="Sonraki duyuru">${right}</button>` : ""}
    <button type="button" class="campaignClose" data-close-campaign aria-label="Duyuruyu kapat">${closeIcon}</button>
  </aside>`;
}

function page({ root, title, main, className = "", productId = "", script = "" }: {
  root: string; title: string; main: string; className?: string; productId?: string; script?: string;
}) {
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${html(title)}</title>
  <link rel="icon" href="data:,">
  <style>${styles}</style>
</head>
<body>
<div class="preview storefront pagesDemo" data-root="${root}">
  <a class="skip" href="#icerik">İçeriğe geç</a>
  ${campaignBar(root)}
  <header class="header"><div class="headerInner">
    <div class="headerTools">
      <button type="button" class="iconButton" data-open="menu" aria-label="Menüyü aç" aria-haspopup="dialog">${icon('<path d="M3 6h18M3 12h18M3 18h18"/>')}</button>
      <button type="button" class="iconButton" data-open="arama" aria-label="Ürün ara" aria-haspopup="dialog">${icon('<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 5 5"/>')}</button>
    </div>
    <a class="wordmark" href="${root}" aria-label="${brand} ana sayfa">${html(store.name.toLocaleUpperCase("tr-TR"))}<span>${html(store.subtitle.toLocaleUpperCase("tr-TR"))}</span></a>
    ${settings.whatsapp ? `<a class="headerAction" href="https://wa.me/${settings.whatsapp}">WhatsApp’tan yaz</a>` : `<a class="headerAction" href="${root}#iletisim">Bize ulaşın</a>`}
  </div></header>
  <dialog class="drawer" id="menu" aria-label="Menü"><div class="drawerBody">
    <div class="drawerTop"><a class="drawerHome" href="${root}">Ana Sayfa</a><button type="button" class="iconButton" data-close aria-label="Menüyü kapat">${closeIcon}</button></div>
    <h2 id="menu-title" class="drawerHeading">Koleksiyon</h2>
    <nav aria-labelledby="menu-title"><ul class="drawerList">
      ${categoryTabs(categories).map((category) => `<li><a data-category-link href="${root}${category ? `?kategori=${encodeURIComponent(category)}` : ""}#koleksiyon">${html(category || "Tümü")}</a></li>`).join("")}
    </ul></nav>
    <section aria-labelledby="menu-store"><h2 id="menu-store">Mağazamız</h2>
      <p class="drawerSlogan">${html(store.slogan)}</p>
      <h3>Konum</h3>${settings.address ? `<p>${html(settings.address)}<br><a class="drawerMap" href="${html(mapsHref(settings.address))}" target="_blank" rel="noreferrer">${pinIcon}Google Haritalar’da aç</a></p>` : "<p>Mağaza adresi henüz eklenmedi.</p>"}
      <h3>İletişim</h3>${settings.phone ? `<p><a href="tel:${settings.phone.replace(/[^\d+]/g, "")}">${html(settings.phone)}</a></p>` : ""}${settings.whatsapp ? `<p><a href="https://wa.me/${settings.whatsapp}">WhatsApp’tan yaz</a></p>` : "<p>İletişim numarası henüz eklenmedi.</p>"}
      ${settings.instagram ? `<h3>Bizi takip edin</h3><p><a class="drawerMap" href="${html(instagramHref(settings.instagram))}" target="_blank" rel="noreferrer">${instagramIcon}@${html(settings.instagram)}</a></p>` : ""}
    </section>
    <a class="drawerLegal" href="${root}kvkk/">KVKK aydınlatma metni</a>
  </div></dialog>
  <dialog class="searchPanel" id="arama" aria-label="Ürün ara"><div class="searchBody">
    <form class="searchTop" role="search"><label class="srOnly" for="site-search">Ürün ara</label>
      <input id="site-search" type="search" autocomplete="off" maxlength="80" placeholder="Ürün ara" autofocus>
      <button type="button" class="iconButton" data-close aria-label="Aramayı kapat">${closeIcon}</button></form>
    <p class="searchStatus" role="status">Ürün adı veya çeşidi yaz.</p>
    <div class="searchSuggestions" hidden><p class="suggestionTitle">Bunlara göz atabilirsin:</p><ul class="suggestions">${suggestionCategories.map((category) => `<li><a data-category-link href="${root}?kategori=${encodeURIComponent(category)}#koleksiyon">${html(category)}</a></li>`).join("")}</ul></div>
    <ul class="searchResults"></ul>
  </div></dialog>
  <script type="application/json" id="urunler">${searchData}</script>
  ${content.assistant.active ? `<script type="application/json" id="sohbet">${chatData}</script>` : ""}
  <main id="icerik"${className ? ` class="${className}"` : ""}>${main}</main>
  <footer class="footer"><a href="${root}">${brand}</a><a href="${root}kvkk/">KVKK</a><button type="button" class="lockButton" data-lock>Demoyu kilitle</button></footer>
  ${content.assistant.active ? `<div class="assistant" data-product="${productId}"></div>` : ""}
</div>
${content.assistant.active ? `<script type="text/plain" data-demo-script>{
${chatScript}
}</script>` : ""}
<script type="text/plain" data-demo-script>{
${pageScript}
${script}
}</script>
</body>
</html>`;
}

const { quote } = await getQuoteStatus();
const time = quote ? `<p class="pagesTime" title="Fiyatların son güncellenme saati">${icon(`<path d="${clockIconPath}"/>`)}<span class="srOnly">Fiyatların son güncellenme saati:</span><time datetime="${quote.observedAt}">${new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date(quote.observedAt))}</time></p>` : "";
const favorites = content.bestSellers.active ? listBestSellers(catalog).map((product) => items.find((item) => item.id === product.id)).filter((item) => item !== undefined) : [];
const tiles = categories.map((category) => `
  <a class="categoryTile" href="?kategori=${encodeURIComponent(category)}#koleksiyon" data-tile="${html(category)}"><span class="categoryImage">${image(items.find((item) => item.category === category)?.photos[0]?.small, "")}</span><span>${html(category)}</span></a>`).join("");

const pages = [
  { path: "", primary: hero, html: page({ root: "./", title: store.fullName, script: filtersScript, main: `
    <section class="hero" aria-labelledby="hero-title">
      <div class="heroVisual"><img data-gizli="${hero.full}" data-mobile="${hero.mobile}" data-critical alt="" width="1400" height="933"></div>
      <div class="heroContent">
        ${content.hero.kicker ? `<p class="kicker"><span aria-hidden="true"></span> ${html(content.hero.kicker)}</p>` : ""}
        <h1 id="hero-title">${html(content.hero.title)}${content.hero.emphasis ? `<br><em>${html(content.hero.emphasis)}</em>` : ""}</h1>
        ${content.hero.description ? `<p class="heroDescription">${html(content.hero.description)}</p>` : ""}
        <a class="primary" href="#koleksiyon">${html(content.hero.button)}</a>
      </div>
    </section>
    <section id="kategoriler" class="categorySection" aria-labelledby="category-title"><div class="collectionInner">
      <h2 id="category-title">Kategorileri keşfet</h2><div class="categoryTiles">${tiles}</div>
    </div></section>
    ${favorites.length ? `<section id="cok-satanlar" class="bestSellers" aria-labelledby="best-title"><div class="collectionInner">
      <div class="collectionTop"><div><h2 id="best-title">${html(content.bestSellers.title)}</h2>${content.bestSellers.note ? `<p>${html(content.bestSellers.note)}</p>` : ""}</div></div>
      <div class="railWrap"><div class="rail" role="group" aria-label="${html(content.bestSellers.title)}" tabindex="0">${favorites.map((item) => card(item, "./")).join("").replaceAll("data-category=", "data-rail-category=")}</div>
      <div class="railArrows"><button type="button" class="iconButton" data-rail="-1" aria-label="Önceki ürünler">${left}</button><button type="button" class="iconButton" data-rail="1" aria-label="Sonraki ürünler">${right}</button></div></div>
    </div></section>` : ""}
    <section id="koleksiyon" class="collection" aria-labelledby="collection-title"><div class="collectionInner">
      <div class="collectionTop"><div class="pagesHeading"><h2 id="collection-title">Koleksiyon</h2>${time}</div>
        <div class="filters" aria-label="Ürün kategorileri" role="group" id="filtreler" hidden>${categoryTabs(categories).map((category) => `<button type="button" data-filter="${html(category || "Tümü")}" aria-pressed="${!category}">${html(category || "Tümü")}</button>`).join("")}</div></div>
      <p class="srOnly" id="filtre-sonucu" role="status"></p>
      <div class="results" id="arama-sonucu" hidden><p></p><a href="./#koleksiyon" data-clear-search>Aramayı temizle</a></div>
      <div class="empty" id="arama-onerileri" hidden><p>Aramana uygun ürün bulunamadı.</p><p class="suggestionTitle">Bunlara göz atabilirsin:</p><ul class="suggestions">${suggestionCategories.map((category) => `<li><a href="?kategori=${encodeURIComponent(category)}#koleksiyon" data-tile="${html(category)}">${html(category)}</a></li>`).join("")}<li><a href="./#koleksiyon" data-clear-search>Tüm ürünler</a></li></ul></div>
      <div class="products">${items.map((item) => card(item, "./")).join("")}</div>
    </div></section>
    <section class="contact" id="iletisim" aria-labelledby="contact-title">
      <div class="contactCopy">
        <h2 id="contact-title">Bize ulaşın</h2>
        ${settings.whatsapp || settings.phone ? "<p>Ürünlerin güncel fiyatı ve mağazadaki durumu hakkında bilgi alın.</p>" : ""}
        ${settings.address ? `<address class="address">${html(settings.address)}</address>` : ""}
        ${!settings.address && !settings.whatsapp && !settings.phone ? "<p>Mağaza iletişim bilgileri henüz eklenmedi.</p>" : ""}
      </div>
      ${settings.whatsapp || settings.phone ? `<div class="contactActions">
        ${settings.whatsapp ? `<a class="primary" href="https://wa.me/${settings.whatsapp}">WhatsApp’tan yaz</a>` : ""}
        ${settings.phone ? `<a class="primary"${settings.whatsapp ? " data-secondary" : ""} href="tel:${settings.phone.replace(/[^\d+]/g, "")}">Telefonla ara</a>` : ""}
      </div>` : ""}
      <p class="contactLegal"><a href="./kvkk/">KVKK aydınlatma metni</a></p>
    </section>` }) },
  ...items.map((item) => {
    const related = items.filter((other) => other.id !== item.id && other.category === item.category).slice(0, 4);
    const message = encodeURIComponent(`Merhaba, ${item.name} ürünü hakkında bilgi alabilir miyim?`);
    return { path: `urun/${item.id}/`, primary: item.photos[0], html: page({ root: "../../", title: `${item.name} · ${store.fullName}`, productId: item.id, main: `
    <section class="productHero productHeroPhotos" aria-label="${html(item.name)} fotoğrafı">
      <div class="gallery"><div class="galleryStage">
        <div class="galleryTrack" role="group" aria-label="${html(item.name)} fotoğrafları" tabindex="0">${item.photos.map((photo, index) => `<div class="galleryItem"><img data-gizli="${photo.full}" data-mobile="${photo.mobile}" ${index === 0 ? "data-critical" : ""} alt="${html(item.name)}${index ? `, ${index + 1}. fotoğraf` : ""}" width="1100" height="1100"></div>`).join("")}</div>
        ${item.photos.length > 1 ? `<button type="button" class="galleryArrow" data-side="left" aria-label="Önceki fotoğraf">${left}</button><button type="button" class="galleryArrow" data-side="right" aria-label="Sonraki fotoğraf">${right}</button>` : ""}
      </div>${item.photos.length > 1 ? `<div class="galleryThumbs">${item.photos.map((photo, index) => `<button type="button" aria-label="${index + 1}. fotoğrafı göster">${image(photo.small, "")}</button>`).join("")}</div>` : ""}</div>
      <a class="scrollCue" href="#aciklama">Ürün açıklaması ${icon('<path d="m5 9 7 7 7-7"/>')}</a>
    </section>
    <section id="aciklama" class="productInfo">
      <nav class="breadcrumb" aria-label="Bulunduğun yer"><a href="../../#koleksiyon">Koleksiyon</a><span aria-hidden="true">/</span><a href="../../?kategori=${encodeURIComponent(item.category)}#koleksiyon">${html(item.category)}</a></nav>
      <div class="detailText"><h1>${html(item.name)}</h1>
        ${item.material ? `<p class="detailMaterial">${html(item.material)}</p>` : ""}${item.specs ? `<p class="detailSpecs">${item.specs}</p>` : ""}
        <p class="detailPrice">${item.price}</p>${item.description ? `<p class="detailDescription">${html(item.description)}</p>` : ""}
        ${settings.whatsapp ? `<a class="primary" href="https://wa.me/${settings.whatsapp}?text=${message}">WhatsApp’tan sor</a>` : ""}
        <p class="detailLegal">Bize yazmadan önce <a href="../../kvkk/">KVKK aydınlatma metnini</a> okuyabilirsin.</p></div>
    </section>
    ${related.length ? `<section class="collection" aria-labelledby="related-title"><div class="collectionInner"><div class="collectionTop"><h2 id="related-title">Aynı kategoriden</h2></div><div class="products">${related.map((other) => card(other, "../../")).join("")}</div></div></section>` : ""}` }) };
  }),
  { path: "kvkk/", primary: undefined, html: page({ root: "../", title: `KVKK aydınlatma metni · ${store.fullName}`, className: "legal", main: `
    <h1>KVKK aydınlatma metni</h1><p class="legalNotice" role="note">${kvkkDraftNotice}</p>
    ${kvkkSections(settings, "GitHub Pages hizmetini sağlayan GitHub ile paylaşılır").map(({ title, paragraphs = [], items: list = [] }) => `<section><h2>${title}</h2>${paragraphs.map((text) => `<p>${html(text)}</p>`).join("")}${list.length ? `<ul>${list.map((text) => `<li>${html(text)}</li>`).join("")}</ul>` : ""}</section>`).join("")}` }) },
  { path: "panel/", primary: undefined, html: await panelDemo(seal, categories) },
];

const gate = read("./demo-gate.js");
function lockedPage(root: string, sealed: string, primary?: ResponsivePhoto, panel = false) {
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="referrer" content="no-referrer">
  <title>${panel ? "Panel demosu" : "Özel demo"}</title>
  <link rel="icon" href="data:,">
  <style>
    * { box-sizing: border-box; } body { margin: 0; min-height: 100vh; min-height: 100dvh; display: grid; place-content: center; padding: 24px; background: #f6f5f2; color: #1c1e21; font: 16px/1.5 "Avenir Next", Avenir, system-ui, sans-serif; }
    main { width: min(360px, calc(100vw - 48px)); } h1 { margin: 0 0 8px; font: 600 2rem/1.1 "Iowan Old Style", Baskerville, Georgia, serif; } p { margin: 0 0 20px; color: #55585d; }
    label { display: grid; gap: 6px; font-weight: 600; } input, button { min-height: 50px; width: 100%; padding: 10px 14px; border: 1px solid #8a9490; border-radius: 12px; font: inherit; }
    button { margin-top: 14px; border-color: #1c1e21; background: #1c1e21; color: #fff; font-weight: 700; cursor: pointer; } :focus-visible { outline: 3px solid #7a5c1e; outline-offset: 3px; }
    [role=alert] { min-height: 24px; margin: 14px 0 0; color: #9c3324; } [data-state=busy] form { visibility: hidden; } [data-state=busy] main::after { content: "Açılıyor…"; color: #55585d; }
  </style>
</head>
<body data-state="busy">
<main>
  <h1>${panel ? "Panel demosu" : "Özel demo"}</h1><p>${panel ? "Vitrin demosunun parolasıyla giriş yap." : "Bu vitrin yalnızca davetliler içindir."}</p>
  <form><label>Parola<input type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required></label><button>${panel ? "Paneli aç" : "Vitrini aç"}</button></form>
  <p role="alert"></p><noscript>Demoyu açmak için JavaScript gerekir.</noscript>
</main>
<script type="application/json" id="kilit">${json({ root, page: sealed, primary: primary && { full: primary.full, mobile: primary.mobile }, salt: salt.toString("base64"), iterations, fonts })}</script>
<script>${gate}</script>
</body>
</html>
`;
}
const shells = new Set<string>();
for (const { path, html: source, primary } of pages) {
  // The static host cannot apply HTTP compression after encryption.
  const sealed = seal(gzipSync(source));
  const depth = path.split("/").filter(Boolean).length;
  mkdirSync(new URL(path, output), { recursive: true });
  writeFileSync(new URL(`${path}index.html`, output), lockedPage(depth ? "../".repeat(depth) : "./", sealed, primary, path === "panel/"));
  shells.add(`${path}index.html`);
}
for (const file of readdirSync(output, { recursive: true, encoding: "utf8" })) {
  if ((file.endsWith(".bin") && !written.has(file)) || (file.endsWith(".html") && !shells.has(file))) rmSync(new URL(file, output));
}
console.log(`demo-korumali/ hazır: ${pages.length} sayfa, ${written.size} şifreli dosya. Parola: .data/demo-parola`);
