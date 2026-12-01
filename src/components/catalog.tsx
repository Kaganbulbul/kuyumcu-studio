import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog-store";
import { catalogHref, matchesCatalogQuery } from "@/lib/catalog-filter";
import { categoryTabs } from "@/lib/categories";
import { formatPrice } from "@/lib/format-price";
import { formatSpecs } from "@/lib/format-specs";
import { productWhatsApp } from "@/lib/whatsapp";
import { productPhotoUrl } from "@/lib/photo-url";
import { ProductFrames } from "./product-frames";
import { ProductImage } from "./product-image";
import styles from "./storefront.module.css";

type ContactSettings = { whatsapp: string; website: string };

export function Catalog({ products, whatsapp, website, category, query }: ContactSettings & {
  products: CatalogProduct[];
  category: string;
  query: string;
}) {
  const visible = products.filter((product) =>
    (!category || product.category === category) &&
    matchesCatalogQuery([product.name, product.category, product.material, product.description], query),
  );

  return (
    <section id="koleksiyon" className={styles.collection} aria-labelledby="collection-title">
      <div className={styles.collectionInner}>
        <div className={styles.collectionTop}>
          <h2 id="collection-title">Koleksiyon</h2>
          <form className={styles.search} action="/#koleksiyon" method="get" role="search" aria-label="Katalog">
            {category && <input type="hidden" name="kategori" value={category} />}
            <label className={styles.srOnly} htmlFor="catalog-search">Koleksiyonda ara</label>
            <input id="catalog-search" type="search" name="q" defaultValue={query} maxLength={80} placeholder="Ürün veya malzeme ara" />
            <button type="submit">Ara</button>
          </form>
        </div>
        <nav className={styles.filters} aria-label="Koleksiyon kategorileri">
          {categoryTabs.map((item) => (
            <Link key={item} href={catalogHref(item, query)} aria-current={item === category ? "true" : undefined}>
              {item || "Tümü"}
            </Link>
          ))}
        </nav>
        <div className={styles.results}>
          <p>{visible.length} ürün{query && ` · “${query}”`}</p>
          {(category || query) && <Link href={catalogHref()}>Filtreleri temizle</Link>}
        </div>
        {visible.length ? <ProductGrid products={visible} whatsapp={whatsapp} website={website} /> : (
          <div className={styles.empty}>
            <p>{query ? "Aramana uygun ürün bulunamadı." : "Bu kategoride henüz yayımlanmış ürün yok."}</p>
            {(category || query) && <Link href={catalogHref()}>Tüm ürünleri gör</Link>}
          </div>
        )}
      </div>
    </section>
  );
}

export function ProductGrid(props: ContactSettings & { products: CatalogProduct[] }) {
  return <div className={styles.products}><ProductCards {...props} /></div>;
}

export function ProductCards({ products, whatsapp, website }: ContactSettings & { products: CatalogProduct[] }) {
  return (
    <>
      {products.map((product) => {
        const detail = `/urun/${product.id}`;
        const specs = formatSpecs(product);
        const contact = productWhatsApp(whatsapp, website, product.id, product.name);
        return (
          <article className={styles.product} key={product.id}>
            <Link href={detail} prefetch className={styles.productImage} aria-label={`${product.name} ürününü incele`}>
              <ProductFrames extra={product.photoIds.slice(1, 4).map((photo) => productPhotoUrl(product.id, photo, true))}>
                <ProductImage {...product} />
              </ProductFrames>
            </Link>
            <div className={styles.productContent}>
              <p>{product.category}{product.material && ` · ${product.material}`}</p>
              <h3><Link href={detail} prefetch>{product.name}</Link></h3>
              {specs && <p className={styles.productSpecs}>{specs}</p>}
              <p className={styles.productPrice}>{product.priceKurus === null ? "Fiyat sorunuz." : formatPrice(product.priceKurus)}</p>
              {contact ? (
                <a className={styles.productAction} href={contact} aria-label={`${product.name} için WhatsApp’tan bilgi al`}>WhatsApp’tan sor</a>
              ) : <Link className={styles.productAction} href={detail}>Ürünü incele</Link>}
            </div>
          </article>
        );
      })}
    </>
  );
}
