import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductGrid } from "@/components/catalog";
import { ProductImage } from "@/components/product-image";
import { StorefrontFrame } from "@/components/storefront-frame";
import styles from "@/components/storefront.module.css";
import { catalogHref } from "@/lib/catalog-filter";
import { getCatalogProduct, getShopSettings, listCatalogProducts } from "@/lib/catalog-store";
import { formatPrice } from "@/lib/format-price";
import { formatSpecs } from "@/lib/format-specs";
import { productWhatsApp } from "@/lib/whatsapp";

export default async function ProductPage({ params }: PageProps<"/urun/[id]">) {
  const { id } = await params;
  await connection();
  const product = getCatalogProduct(id);
  if (!product) notFound();

  const { whatsapp, website } = getShopSettings();
  const contact = productWhatsApp(whatsapp, website, product.id, product.name);
  const specs = formatSpecs(product);
  const related = listCatalogProducts()
    .filter((item) => item.id !== product.id && item.category === product.category)
    .slice(0, 4);

  return (
    <StorefrontFrame whatsapp={whatsapp}>
      <main id="icerik">
        <div className={styles.detailContainer}>
          <nav className={styles.breadcrumb} aria-label="Bulunduğun yer">
            <Link href={catalogHref()}>Koleksiyon</Link>
            <span aria-hidden="true">/</span>
            <Link href={catalogHref(product.category)}>{product.category}</Link>
          </nav>
          <div className={styles.detailGrid}>
            <div className={styles.detailMedia}><ProductImage {...product} large /></div>
            <div className={styles.detailText}>
              <p className={styles.kicker}><span aria-hidden="true" />{product.category}</p>
              <h1>{product.name}</h1>
              {product.material && <p className={styles.detailMaterial}>{product.material}</p>}
              {specs && <p className={styles.detailSpecs}>{specs}</p>}
              <p className={styles.detailPrice}>
                {product.priceKurus === null ? "Fiyat bilgisi için mağazaya danış." : `Demo fiyatı: ${formatPrice(product.priceKurus)}`}
              </p>
              {contact ? <a className={styles.primary} href={contact}>WhatsApp’tan sor</a> :
                <Link className={styles.primary} href="/#iletisim">Mağaza iletişimi</Link>}
              {product.description && <p className={styles.detailDescription}>{product.description}</p>}
            </div>
          </div>
        </div>
        {related.length > 0 && (
          <section className={styles.collection} aria-labelledby="related-title">
            <div className={styles.collectionInner}>
              <div className={styles.collectionTop}><h2 id="related-title">Aynı kategoriden</h2></div>
              <ProductGrid products={related} whatsapp={whatsapp} website={website} />
            </div>
          </section>
        )}
      </main>
    </StorefrontFrame>
  );
}
