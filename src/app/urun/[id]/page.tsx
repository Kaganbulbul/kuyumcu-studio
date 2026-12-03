import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { keepPricesFresh } from "@/lib/quote-refresh";
import { ProductGrid } from "@/components/catalog";
import { ProductGallery } from "@/components/product-gallery";
import { PriceRefresher } from "@/components/price-refresher";
import { ProductImage } from "@/components/product-image";
import { StorefrontFrame } from "@/components/storefront-frame";
import styles from "@/components/storefront.module.css";
import { catalogHref } from "@/lib/catalog-filter";
import { getCatalogProduct, getShopSettings, listRelatedProducts } from "@/lib/catalog-store";
import { formatPrice } from "@/lib/format-price";
import { formatSpecs } from "@/lib/format-specs";
import { productPhotoUrl } from "@/lib/photo-url";
import { productWhatsApp } from "@/lib/whatsapp";

export default async function ProductPage({ params }: PageProps<"/urun/[id]">) {
  const { id } = await params;
  await connection();
  await keepPricesFresh();
  const product = await getCatalogProduct(id);
  if (!product) notFound();

  const settings = await getShopSettings();
  const { whatsapp, website } = settings;
  const contact = productWhatsApp(whatsapp, website, product.id, product.name);
  const specs = formatSpecs(product);
  const price = product.priceKurus === null ? "Fiyat bilgisi için mağazaya danış." : formatPrice(product.priceKurus);
  const photos = product.photoIds.map((photo) => ({
    full: productPhotoUrl(product.id, photo),
    mobile: productPhotoUrl(product.id, photo, "mobile"),
    small: productPhotoUrl(product.id, photo, true),
  }));
  const related = await listRelatedProducts(product.id, product.category);

  return (
    <StorefrontFrame settings={settings} productId={product.id}>
      <PriceRefresher />
      <main id="icerik">
        <section className={`${styles.productHero} ${photos.length ? styles.productHeroPhotos : ""}`} aria-label={`${product.name} fotoğrafı`}>
          {photos.length ? <ProductGallery name={product.name} photos={photos} /> : (
            <>
              <div className={styles.productBackdrop} aria-hidden="true"><ProductImage {...product} decorative /></div>
              <div className={styles.productPhoto}><ProductImage {...product} large /></div>
            </>
          )}
          <a className={styles.scrollCue} href="#aciklama">
            Ürün açıklaması
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>
          </a>
        </section>
        <section id="aciklama" className={styles.productInfo}>
          <nav className={styles.breadcrumb} aria-label="Bulunduğun yer">
            <Link href={catalogHref()}>Koleksiyon</Link>
            <span aria-hidden="true">/</span>
            <Link href={catalogHref(product.category)}>{product.category}</Link>
          </nav>
          <div className={styles.detailText}>
            <h1>{product.name}</h1>
            {product.material && <p className={styles.detailMaterial}>{product.material}</p>}
            {specs && <p className={styles.detailSpecs}>{specs}</p>}
            <p className={styles.detailPrice}>
              {price}
            </p>
            {product.description && <p className={styles.detailDescription}>{product.description}</p>}
            {contact ? <a className={styles.primary} href={contact}>WhatsApp’tan sor</a> :
              <Link className={styles.primary} href="/#iletisim">Mağaza iletişimi</Link>}
            <p className={styles.detailLegal}>Bize yazmadan önce <Link href="/kvkk">KVKK aydınlatma metnini</Link> okuyabilirsin.</p>
          </div>
        </section>
        {related.length > 0 && (
          <section className={styles.collection} aria-labelledby="related-title">
            <div className={styles.collectionInner}>
              <div className={styles.collectionTop}><h2 id="related-title">Aynı kategoriden</h2></div>
              <ProductGrid products={related} whatsapp={whatsapp} website={website} prefetchCount={0} />
            </div>
          </section>
        )}
      </main>
    </StorefrontFrame>
  );
}
