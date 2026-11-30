import Image from "next/image";
import Link from "next/link";
import { Catalog } from "@/components/catalog";
import { ProductImage } from "@/components/product-image";
import { StorefrontFrame } from "@/components/storefront-frame";
import styles from "@/components/storefront.module.css";
import { catalogHref, readCatalogFilter } from "@/lib/catalog-filter";
import { categories } from "@/lib/categories";
import { getShopSettings, listCatalogProducts } from "@/lib/catalog-store";

export default async function Home({ searchParams }: PageProps<"/">) {
  const filter = readCatalogFilter(await searchParams);
  const settings = getShopSettings();
  const products = listCatalogProducts();
  const featuredCategories = categories.map((name) => ({
    name, product: products.find((product) => product.category === name),
  }));

  return (
    <StorefrontFrame settings={settings}>
      <main id="icerik">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroVisual}>
            <Image
              src="/tasarim/petrol.webp"
              alt="Petrol mavisi kumaş üzerinde altın bilezikler takan bir el"
              fill
              preload
              sizes="(max-width: 760px) 100vw, (max-width: 1320px) 58vw, 765px"
            />
          </div>
          <div className={styles.heroContent}>
            <p className={styles.kicker}><span aria-hidden="true" /> LÂL KOLEKSİYONU</p>
            <h1 id="hero-title">Altının en<br /><em>sade hâli.</em></h1>
            <p className={styles.heroDescription}>Altın bileziklerden gram altına, aradığın parçayı keşfet. Güncel fiyat ve stok için kuyumcuya danış.</p>
            <Link className={styles.primary} href={catalogHref()}>Koleksiyonu keşfet</Link>
          </div>
        </section>

        <section id="kategoriler" className={styles.categorySection} aria-labelledby="category-title">
          <div className={styles.collectionInner}>
            <h2 id="category-title">Kategorileri keşfet</h2>
            <div className={styles.categoryTiles}>
              {featuredCategories.map(({ name, product }) => (
                <Link href={catalogHref(name)} className={styles.categoryTile} key={name}>
                  <span className={styles.categoryImage}>{product && <ProductImage {...product} decorative />}</span>
                  <span>{name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <Catalog products={products} whatsapp={settings.whatsapp} website={settings.website} {...filter} />

        <section id="iletisim" className={styles.contact} aria-labelledby="contact-title">
          <div>
            <h2 id="contact-title">Bize ulaşın</h2>
            {settings.address && <address className={styles.address}>{settings.address}</address>}
            {settings.whatsapp && <p>Ürünlerin güncel fiyatını veya mağazada bulunup bulunmadığını sor.</p>}
            {settings.phone && <p><a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone}</a></p>}
            {!settings.address && !settings.whatsapp && !settings.phone && <p>Mağaza iletişim bilgileri henüz eklenmedi.</p>}
            <p className={styles.contactLegal}>Bize yazmadan önce <Link href="/kvkk">KVKK aydınlatma metnini</Link> okuyabilirsin.</p>
          </div>
          {settings.whatsapp && <a className={styles.primary} href={`https://wa.me/${settings.whatsapp}`}>WhatsApp’tan yaz</a>}
        </section>
      </main>
    </StorefrontFrame>
  );
}
