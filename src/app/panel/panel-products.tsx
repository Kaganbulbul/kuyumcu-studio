import Image from "next/image";
import Link from "next/link";
import { matchesCatalogQuery } from "@/lib/catalog-filter";
import { categoryNameLimit, productPhotoLimit, type AdminProduct } from "@/lib/catalog-store";
import { formatPrice } from "@/lib/format-price";
import { formatSpecs } from "@/lib/format-specs";
import { photoByteLimit } from "@/lib/photo-upload";
import { productPhotoUrl } from "@/lib/photo-url";
import { deleteProduct, saveProduct, togglePublished } from "./actions";
import { CategoryPicker, PhotoPicker, PurityPicker, SubmitButton } from "./panel-controls";
import styles from "./panel.module.css";

const states: Record<string, (product: AdminProduct) => boolean> = {
  yayinda: (product) => Boolean(product.published),
  taslak: (product) => !product.published,
  fotografsiz: (product) => !product.hasPhoto,
  fiyatsiz: (product) => product.priceKurus === null,
};

export function Thumb({ product }: { product: AdminProduct }) {
  return (
    <span className={styles.thumb}>
      {product.hasPhoto && <Image unoptimized src={productPhotoUrl(product.id, product.photoIds[0], true)} alt="" width={56} height={56} />}
    </span>
  );
}

// Products are numbered in the order they were added, so "newest" is the highest number.
const orders: Record<string, (a: AdminProduct, b: AdminProduct) => number> = {
  yeni: (a, b) => b.addedOrder - a.addedOrder,
  eski: (a, b) => a.addedOrder - b.addedOrder,
};

export function ProductList({ products, categories, query, category, state, order }: {
  products: AdminProduct[]; categories: string[]; query: string; category: string; state: string; order: string;
}) {
  const visible = products.filter((product) =>
    (!category || product.category === category) &&
    (!Object.hasOwn(states, state) || states[state](product)) &&
    matchesCatalogQuery([product.name, product.category, product.material], query));
  if (Object.hasOwn(orders, order)) visible.sort(orders[order]);

  return (
    <section className={styles.card}>
      <div className={styles.cardTop}><h2>Ürünler</h2><Link className={styles.primary} href="/panel?urun=yeni">Ürün ekle</Link></div>
      <form className={styles.filters} action="/panel" method="get" role="search" aria-label="Ürünler">
        <input type="hidden" name="bolum" value="urunler" />
        <label>Ara<input name="ara" type="search" defaultValue={query} maxLength={80} /></label>
        <label>Kategori<select name="kategori" defaultValue={category}><option value="">Tümü</option>{categories.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label>Durum<select name="durum" defaultValue={state}>
          <option value="">Tümü</option><option value="yayinda">Yayında</option><option value="taslak">Taslak</option>
          <option value="fotografsiz">Fotoğrafı yok</option><option value="fiyatsiz">Fiyatı yok</option>
        </select></label>
        <label>Sıralama<select name="sirala" defaultValue={order}>
          <option value="">Kategoriye göre</option><option value="yeni">En yeni</option><option value="eski">En eski</option>
        </select></label>
        <button className={styles.secondary}>Göster</button>
      </form>
      <p className={styles.hint}>{visible.length} ürün</p>
      <ul className={styles.list}>
        {visible.map((product) => (
          <li key={product.id}>
            <Thumb product={product} />
            <div className={styles.listText}>
              <strong>{product.name}</strong>
              <p>{[product.category, formatSpecs(product), product.priceKurus === null ? "Fiyat yok" : formatPrice(product.priceKurus)].filter(Boolean).join(" · ")}</p>
              <p className={styles.badges}>
                <span data-on={product.published ? "" : undefined}>{product.published ? "Yayında" : "Taslak"}</span>
                {product.bestSellerRank !== null && <span data-on="">Çok satan</span>}
              </p>
            </div>
            <div className={styles.rowActions}>
              <form action={togglePublished}>
                <input type="hidden" name="id" value={product.id} /><input type="hidden" name="published" value={product.published ? "0" : "1"} />
                <SubmitButton className={styles.secondary} label={`${product.name}: ${product.published ? "taslağa al" : "yayımla"}`}>{product.published ? "Taslağa al" : "Yayımla"}</SubmitButton>
              </form>
              <Link className={styles.secondary} href={`/panel?urun=${product.id}`} aria-label={`${product.name} ürününü düzenle`}>Düzenle</Link>
            </div>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p>Bu seçime uyan ürün yok.</p>}
    </section>
  );
}

export function ProductForm({ product, categories, missing }: { product?: AdminProduct; categories: string[]; missing: boolean }) {
  if (missing) return <section className={styles.card}><h2>Ürün bulunamadı</h2><Link className={styles.back} href="/panel?bolum=urunler">Ürünlere dön</Link></section>;
  return (
    <>
      <section className={styles.card} id="urun-formu">
        <Link className={styles.back} href="/panel?bolum=urunler">Ürünlere dön</Link>
        <div className={styles.cardTop}>
          <h2>{product ? "Ürünü düzenle" : "Yeni ürün"}</h2>
          {Boolean(product?.published) && <Link className={styles.secondary} href={`/urun/${product?.id}`}>Vitrinde gör</Link>}
        </div>
        {product && product.priceKurus !== null && <p className={styles.hint}>Vitrin fiyatı: {formatPrice(product.priceKurus)}</p>}
        <form action={saveProduct} className={styles.form}>
          <input type="hidden" name="id" value={product?.id ?? ""} />
          <input type="hidden" name="revision" value={product?.revision ?? 0} />
          <div className={styles.columns}>
            <label>Ürün adı<input name="name" defaultValue={product?.name} required maxLength={100} /></label>
            <CategoryPicker categories={categories} value={product?.category ?? ""} nameLimit={categoryNameLimit} />
          </div>
          <p className={styles.hint}><Link href="/panel?bolum=kategoriler">Kategorileri düzenle veya sil</Link></p>
          <label>Detaylı isim<input name="material" defaultValue={product?.material} maxLength={120} /></label>
          <label>Açıklama<textarea name="description" defaultValue={product?.description} rows={3} maxLength={1200} /></label>
          <fieldset>
            <legend>Fotoğraflar</legend>
            {product && product.photoIds.length > 0 && (
              <ul className={styles.photos}>
                {product.photoIds.map((photo, index) => (
                  <li key={photo}>
                    <Image unoptimized src={productPhotoUrl(product.id, photo, true)} alt={`${index + 1}. fotoğraf`} width={140} height={140} />
                    <label className={styles.check}><input type="radio" name="cover" value={photo} defaultChecked={index === 0} />Kapak</label>
                    <label className={styles.check}><input type="checkbox" name="removePhoto" value={photo} />Kaldır</label>
                  </li>
                ))}
              </ul>
            )}
            <PhotoPicker limit={productPhotoLimit} byteLimit={photoByteLimit} />
            <p id="photo-help" className={styles.hint}>En fazla {productPhotoLimit} fotoğraf. Kapak ilk görünür, üstüne gelince sıradaki üç kare gösterilir. Telefon fotoğrafı yeterli, kare çekim en iyi sonucu verir.</p>
          </fieldset>
          <fieldset>
            <legend>Fiyat hesabı</legend>
            <p className={styles.hint}>Fiyat hesaplanacaksa üç alanı da doldurun. Gram ve ayar vitrinde görünür, ek milyem görünmez. Ek milyem yoksa 0 yazın.</p>
            <div className={styles.columns}>
              <label>Gram<input name="grams" inputMode="decimal" defaultValue={product?.weightMilligrams == null ? "" : product.weightMilligrams / 1000} /></label>
              <PurityPicker value={product?.purityMillesimal ?? null} />
              <label>Ek milyem<input name="additional" inputMode="numeric" defaultValue={product?.additionalMillesimal ?? ""} placeholder="Örneğin 300" /></label>
            </div>
          </fieldset>
          <label className={styles.check}><input name="published" type="checkbox" defaultChecked={Boolean(product?.published)} />Vitrinde yayımla</label>
          <label className={styles.check}><input name="bestSeller" type="checkbox" defaultChecked={product?.bestSellerRank != null} />Çok satanlarda göster</label>
          <div className={styles.saveBar}><SubmitButton>Ürünü kaydet</SubmitButton></div>
        </form>
      </section>
      {product && (
        <section className={styles.card}>
          <h2>Ürünü sil</h2>
          <p className={styles.hint}>Ürün, fotoğrafları ve fiyat geçmişi kalıcı olarak silinir. Geçici kaldırmak için taslağa al.</p>
          <form action={deleteProduct}>
            <input type="hidden" name="id" value={product.id} />
            <SubmitButton className={styles.danger} confirm={`${product.name} kalıcı olarak silinsin mi?`}>Kalıcı olarak sil</SubmitButton>
          </form>
        </section>
      )}
    </>
  );
}
