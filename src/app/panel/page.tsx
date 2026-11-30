import Link from "next/link";
import Image from "next/image";
import { categories } from "@/lib/categories";
import { getAdminProduct, getQuoteStatus, getShopSettings, listAdminProducts, type AdminProduct } from "@/lib/catalog-store";
import { formatPrice } from "@/lib/format-price";
import { isPanelConfigured, isPanelSignedIn } from "@/lib/panel-auth";
import { login, logout, saveProduct, saveSettings } from "./actions";

const notices: Record<string, string> = {
  login: "Parola geçersiz.",
  invalid: "Ürün adını, kategoriyi ve metin alanlarını kontrol edin.",
  pricing: "Fiyat için gram, ayar milyemi ve ek milyemin üçünü de doldurun.",
  photo: "Fotoğraf JPEG, PNG veya WebP olmalı ve 750 KB’yi geçmemeli.",
  conflict: "Ürün başka bir oturumda değişti. Güncel bilgileri kontrol edip tekrar kaydedin.",
  saved: "Ürün kaydedildi.",
  "settings-invalid": "WhatsApp numarasını ülke koduyla, site adresini https:// ile girin. Telefon, e-posta ve metin alanlarını kontrol edin.",
  "settings-saved": "Mağaza bilgileri kaydedildi.",
};

export default async function Panel({ searchParams }: {
  searchParams: Promise<{ urun?: string; notice?: string }>;
}) {
  const { urun, notice } = await searchParams;
  const message = typeof notice === "string" && Object.hasOwn(notices, notice) ? notices[notice] : undefined;
  const signedIn = await isPanelSignedIn();
  if (!signedIn) {
    return (
      <main className="section panel-login">
        <Link className="back" href="/">Vitrine dön</Link>
        <h1>Kuyumcu girişi</h1>
        {message && <p role="alert">{message}</p>}
        {isPanelConfigured() ? (
          <form action={login} className="panel-form">
            <label>Panel parolası<input type="password" name="password" autoComplete="current-password" required maxLength={256} /></label>
            <button className="button">Giriş yap</button>
          </form>
        ) : <p>Panel parolası henüz kurulmadı.</p>}
      </main>
    );
  }

  const products = listAdminProducts();
  const settings = getShopSettings();
  const edited = typeof urun === "string" && urun !== "yeni" ? getAdminProduct(urun) : undefined;
  return (
    <main className="section panel">
      <header className="panel-heading">
        <div><p>Kuyumcu Studio · Demo</p><h1>Mağaza paneli</h1></div>
        <div className="panel-actions"><Link className="back" href="/">Vitrini aç</Link><form action={logout}><button className="button">Çıkış yap</button></form></div>
      </header>
      {message && <p className="panel-notice" role={notice?.endsWith("saved") ? "status" : "alert"}>{message}</p>}
      <QuoteStatus />
      <div className="panel-columns">
        <section className="panel-card">
          <div className="panel-title"><h2>Ürünler</h2><Link className="button" href="/panel?urun=yeni#urun-formu">Ürün ekle</Link></div>
          <ul className="panel-list">
            {products.map((product) => (
              <li key={product.id}>
                <div><strong>{product.name}</strong><p>{product.category} · {product.published ? "Yayında" : "Taslak"}</p>
                  {product.priceKurus !== null && <p>{formatPrice(product.priceKurus)}</p>}
                </div>
                <Link href={`/panel?urun=${product.id}#urun-formu`} className="back" aria-label={`${product.name} ürününü düzenle`}>Düzenle</Link>
              </li>
            ))}
          </ul>
        </section>
        <ProductForm key={edited?.id ?? "new"} product={edited} />
      </div>
      <section className="panel-card" id="magaza">
        <h2>Mağaza iletişimi</h2>
        <form action={saveSettings} className="panel-form">
          <label>WhatsApp numarası<input name="whatsapp" type="tel" defaultValue={settings.whatsapp} placeholder="+90 5…" maxLength={25} /></label>
          <label>Telefon<input name="phone" type="tel" defaultValue={settings.phone} maxLength={20} /></label>
          <label>E-posta<input name="email" type="email" defaultValue={settings.email} maxLength={120} /></label>
          <label>Ticari unvan<input name="legalName" defaultValue={settings.legalName} maxLength={200} aria-describedby="legal-name-help" /></label>
          <p id="legal-name-help">KVKK aydınlatma metninde veri sorumlusu olarak görünür.</p>
          <label>Mağaza tarihçesi<textarea name="history" defaultValue={settings.history} rows={4} maxLength={1500} /></label>
          <label>Mağaza adresi<textarea name="address" defaultValue={settings.address} rows={2} maxLength={300} /></label>
          <label>Web sitesi adresi<input name="website" type="url" defaultValue={settings.website} placeholder="https://…" aria-describedby="site-address-help" /></label>
          <p id="site-address-help">Site adresi girildiğinde WhatsApp mesajına ürün bağlantısı eklenir.</p>
          <button className="button">İletişimi kaydet</button>
        </form>
      </section>
    </main>
  );
}

function ProductForm({ product }: { product?: AdminProduct }) {
  return (
    <section className="panel-card" id="urun-formu">
      <h2>{product ? "Ürünü düzenle" : "Yeni ürün"}</h2>
      <form action={saveProduct} className="panel-form">
        <input type="hidden" name="id" value={product?.id ?? ""} />
        <input type="hidden" name="revision" value={product?.revision ?? 0} />
        <label>Ürün adı<input name="name" defaultValue={product?.name} required maxLength={100} /></label>
        <label>Kategori<select name="category" defaultValue={product?.category ?? ""} required>
          <option value="" disabled>Kategori seçin</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select></label>
        <label>Malzeme<input name="material" defaultValue={product?.material} maxLength={120} /></label>
        <label>Açıklama<textarea name="description" defaultValue={product?.description} rows={3} maxLength={1200} /></label>
        {product?.hasPhoto && <Image unoptimized src={`/urun-fotografi/${product.id}`} alt={product.name} width={144} height={144} className="panel-thumbnail" />}
        <label>Fotoğraf<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="photo-help" /></label>
        <p id="photo-help">JPEG, PNG veya WebP. En fazla 750 KB.</p>
        {product?.hasPhoto && <label className="panel-checkbox"><input name="removePhoto" type="checkbox" />Fotoğrafı kaldır</label>}
        <fieldset>
          <legend>Fiyat hesabı</legend>
          <p>Fiyat hesaplanacaksa üç alanı da doldurun. Gram ve ayar vitrinde görünür, ek milyem görünmez. Ek milyem yoksa 0 yazın.</p>
          <div className="panel-fields">
            <label>Gram<input name="grams" inputMode="decimal" defaultValue={product?.weightMilligrams == null ? "" : product.weightMilligrams / 1000} /></label>
            <label>Ayar milyemi<input name="purity" inputMode="numeric" defaultValue={product?.purityMillesimal ?? ""} placeholder="916" /></label>
            <label>Ek milyem<input name="additional" inputMode="numeric" defaultValue={product?.additionalMillesimal ?? ""} placeholder="300" /></label>
          </div>
        </fieldset>
        <label className="panel-checkbox"><input name="published" type="checkbox" defaultChecked={Boolean(product?.published)} />Vitrinde yayımla</label>
        <button className="button">Ürünü kaydet</button>
      </form>
    </section>
  );
}


const istanbulTime = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul",
});

function QuoteStatus() {
  const { quote, lastCheck } = getQuoteStatus();
  return (
    <section className="panel-card" aria-label="Has altın kur durumu">
      <h2>Has Altın Satış</h2>
      {quote ? <p>Son başarılı okuma: {formatPrice(quote.rateKurus)} / gram · <time dateTime={quote.observedAt}>{istanbulTime.format(new Date(quote.observedAt))}</time></p>
        : <p>Henüz geçerli bir kur okunmadı.</p>}
      {lastCheck?.succeeded === 0 && <p role="status">Son kur okuması başarısız. Kayıtlı fiyatlar korunuyor.</p>}
    </section>
  );
}
