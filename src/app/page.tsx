import Image from "next/image";
import Link from "next/link";
import { BestSellersRail } from "@/components/best-sellers";
import { Catalog, ProductCards } from "@/components/catalog";
import { ProductImage } from "@/components/product-image";
import { StorefrontFrame } from "@/components/storefront-frame";
import styles from "@/components/storefront.module.css";
import { catalogHref, readCatalogFilter } from "@/lib/catalog-filter";
import { categories } from "@/lib/categories";
import { getShopSettings, getSiteContent, listBestSellers, listCatalogProducts } from "@/lib/catalog-store";

export default async function Home({ searchParams }: PageProps<"/">) {
  const filter = readCatalogFilter(await searchParams);
  const settings = getShopSettings();
  const products = listCatalogProducts();
  const content = getSiteContent();
  const { hero, bestSellers } = content;
  const favorites = bestSellers.active && !filter.category && !filter.query ? listBestSellers(products) : [];
  const featuredCategories = categories.map((name) => ({
    name, product: products.find((product) => product.category === name),
  }));

  return (
    <StorefrontFrame settings={settings} content={content}>
      <main id="icerik">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroVisual}>
            <Image
              src={hero.imageId === null ? "/tasarim/petrol.webp" : `/vitrin-gorseli/${hero.imageId}`}
              alt={hero.imageId === null ? "Petrol mavisi kumaş üzerinde altın bilezikler takan bir el" : ""}
              fill
              preload
              sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1320px) 58vw, 765px"
            />
          </div>
          <div className={styles.heroContent}>
            {hero.kicker && <p className={styles.kicker}><span aria-hidden="true" /> {hero.kicker}</p>}
            <h1 id="hero-title">{hero.title}{hero.emphasis && <><br /><em>{hero.emphasis}</em></>}</h1>
            {hero.description && <p className={styles.heroDescription}>{hero.description}</p>}
            <Link className={styles.primary} href={catalogHref()}>{hero.button}</Link>
          </div>
        </section>

        <section id="kategoriler" className={styles.categorySection} aria-labelledby="category-title">
          <div className={styles.collectionInner}>
            <h2 id="category-title">Kategorileri keşfet</h2>
            <div className={styles.categoryTiles}>
              {featuredCategories.map(({ name, product }) => (
                <Link href={catalogHref(name)} prefetch={false} className={styles.categoryTile} key={name}>
                  <span className={styles.categoryImage}>{product && <ProductImage {...product} decorative tile />}</span>
                  <span>{name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {favorites.length > 0 && (
          <section id="cok-satanlar" className={styles.bestSellers} aria-labelledby="best-sellers-title">
            <div className={styles.collectionInner}>
              <div className={styles.collectionTop}>
                <div><h2 id="best-sellers-title">{bestSellers.title}</h2>{bestSellers.note && <p>{bestSellers.note}</p>}</div>
              </div>
              <BestSellersRail label={bestSellers.title}>
                <ProductCards products={favorites} whatsapp={settings.whatsapp} website={settings.website} />
              </BestSellersRail>
            </div>
          </section>
        )}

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
