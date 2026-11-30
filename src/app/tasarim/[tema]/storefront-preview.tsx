"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "@/components/storefront.module.css";

const products = [
  { id: "burma", name: "Erzurum Burma Bilezik", category: "Bilezik", detail: "22 ayar · Altın", image: "burma.webp" },
  { id: "gram", name: "Nadir Gram Altın", category: "Gram altın", detail: "24 ayar · 1 gram", image: "gram.webp" },
  { id: "ceyrek", name: "Çeyrek Altın", category: "Sarrafiye", detail: "Yeni tarihli · Ziynet", image: "ceyrek.webp" },
  { id: "gumus", name: "Nadir Gümüş Külçe", category: "Gümüş", detail: "50 gram · Külçe", image: "gumus.webp" },
] as const;

type Product = typeof products[number];
type Theme = "petrol" | "antrasit";

const themes = {
  petrol: {
    name: "Petrol mavisi",
    heroAlt: "Petrol mavisi kumaş üzerinde altın bilezikler takan bir el",
    title: ["Altının en", "sade hâli."],
    subtitle: "Altın bileziklerden gram altına, aradığın parçayı keşfet. Güncel fiyat ve stok için kuyumcuya danış.",
    palette: ["#FEFFFA", "#3D4046", "#0A4962"],
  },
  antrasit: {
    name: "Antrasit ve sarı",
    heroAlt: "Koyu taş üzerinde ışık alan üç altın bilezik",
    title: ["Altın kendini", "gösterir."],
    subtitle: "22 ayar bilezik, gram altın ve sarrafiye seçkisi. Beğendiğin ürünü seç, güncel fiyat ve stok durumunu sor.",
    palette: ["#2B2D31", "#D9DADC", "#FFC93C"],
  },
} satisfies Record<Theme, {
  name: string;
  heroAlt: string;
  title: [string, string];
  subtitle: string;
  palette: string[];
}>;

const filters = ["Tümü", ...products.map(({ category }) => category)];

export function StorefrontPreview({ theme }: { theme: Theme }) {
  const [category, setCategory] = useState("Tümü");
  const [inquiry, setInquiry] = useState<Product | "store" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const content = themes[theme];
  const visible = products.filter((product) => category === "Tümü" || product.category === category);

  useEffect(() => {
    const modal = dialog.current;
    if (inquiry && modal && !modal.open) modal.showModal();
  }, [inquiry]);

  function openInquiry(product: Product | "store") {
    setInquiry(product);
  }

  const chosenProduct = inquiry && inquiry !== "store" ? inquiry : null;

  return (
    <div className={`${styles.preview} ${styles[theme]}`}>
      <a className={styles.skip} href="#icerik">İçeriğe geç</a>
      <div className={styles.reviewBar}>
        <div className={styles.reviewInner}>
          <span>Ana sayfa önizlemesi</span>
          <nav aria-label="Tasarım versiyonları" className={styles.versions}>
            <Link href="/tasarim/petrol" aria-current={theme === "petrol" ? "page" : undefined}>A · Petrol</Link>
            <Link href="/tasarim/antrasit" aria-current={theme === "antrasit" ? "page" : undefined}>B · Antrasit</Link>
          </nav>
          <span className={styles.swatches} aria-label={`${content.name}, yüzde 60, 30 ve 10`}>
            {content.palette.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
          </span>
        </div>
      </div>

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a className={styles.wordmark} href="#icerik" aria-label="Lâl Kuyumculuk ana sayfa">LÂL<span>KUYUMCULUK</span></a>
          <nav className={styles.mainNav} aria-label="Ana menü">
            <a href="#secim" onClick={() => setCategory("Gram altın")}>Gram altın</a>
            <a href="#secim" onClick={() => setCategory("Bilezik")}>Bilezik</a>
            <a href="#secim" onClick={() => setCategory("Sarrafiye")}>Sarrafiye</a>
            <a href="#secim" onClick={() => setCategory("Gümüş")}>Gümüş</a>
          </nav>
          <button className={styles.headerAction} onClick={() => openInquiry("store")}>WhatsApp’tan yaz</button>
        </div>
      </header>

      <main id="icerik">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroVisual}>
            <Image src={`/tasarim/${theme}.webp`} alt={content.heroAlt} fill preload sizes={theme === "petrol" ? "(max-width: 760px) 100vw, 60vw" : "100vw"} />
          </div>
          <div className={styles.heroContent}>
            <p className={styles.kicker}><span aria-hidden="true" /> LÂL KOLEKSİYONU</p>
            <h1 id="hero-title">{content.title[0]}<br /><em>{content.title[1]}</em></h1>
            <p className={styles.heroDescription}>{content.subtitle}</p>
            <a className={styles.primary} href="#secim" onClick={() => setCategory("Tümü")}>Koleksiyonu keşfet</a>
          </div>
        </section>

        <section id="secim" className={styles.collection} aria-labelledby="collection-title">
          <div className={styles.collectionInner}>
            <div className={styles.collectionTop}>
              <h2 id="collection-title">Vitrinden seçkiler</h2>
              <div className={styles.filters} role="group" aria-label="Ürün kategorileri">
                {filters.map((item) => (
                  <button key={item} type="button" aria-pressed={item === category} onClick={() => setCategory(item)}>{item}</button>
                ))}
              </div>
            </div>
            <p className={styles.srOnly} role="status">{visible.length} ürün gösteriliyor</p>
            <div className={styles.products}>
              {visible.map((product) => (
                <article key={product.id} className={styles.product}>
                  <button type="button" className={styles.productImage} onClick={() => openInquiry(product)} aria-label={`${product.name} fiyat bilgisi`}>
                    <Image src={`/tasarim/${product.image}`} fill alt="" sizes="(max-width: 560px) 45vw, (max-width: 820px) 45vw, 25vw" />
                  </button>
                  <div className={styles.productContent}>
                    <p>{product.detail}</p>
                    <h3>{product.name}</h3>
                    <button onClick={() => openInquiry(product)}>Fiyat sor</button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.contact} aria-labelledby="contact-title">
          <div><h2 id="contact-title">Aklındaki ürünü sor.</h2><p>Fiyatı ve mağazada bulunup bulunmadığını WhatsApp üzerinden öğren.</p></div>
          <button className={styles.primary} onClick={() => openInquiry("store")}>WhatsApp’tan yaz</button>
        </section>
      </main>

      <footer className={styles.footer}>
        <a href="#icerik">Lâl Kuyumculuk</a>
        <span>Tasarım önizlemesi · Örnek katalog</span>
        <a href="https://levagold.com/" target="_blank" rel="noreferrer">Ürün görselleri · Leva Gold</a>
      </footer>

      <dialog ref={dialog} className={styles.dialog} onClose={() => setInquiry(null)} aria-labelledby="inquiry-title">
        <form method="dialog"><button className={styles.close} aria-label="Pencereyi kapat">×</button></form>
        <h2 id="inquiry-title">WhatsApp önizlemesi</h2>
        <p>Mağaza numarası tanımlandığında bu mesaj WhatsApp’ta açılır.</p>
        <blockquote>{chosenProduct ? `Merhaba, ${chosenProduct.name} için güncel fiyat ve stok bilgisi alabilir miyim?` : "Merhaba, koleksiyonunuz hakkında bilgi alabilir miyim?"}</blockquote>
        <form method="dialog"><button className={styles.primary}>Vitrine dön</button></form>
      </dialog>
    </div>
  );
}
