import Link from "next/link";
import type { ReactNode } from "react";
import { store } from "@/lib/catalog";
import styles from "./storefront.module.css";

export function StorefrontFrame({ children, whatsapp }: { children: ReactNode; whatsapp: string }) {
  return (
    <div className={`${styles.preview} ${styles.storefront}`}>
      <a className={styles.skip} href="#icerik">İçeriğe geç</a>
      {store.demo && <div className={styles.demoBar}>Örnek mağaza</div>}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.wordmark} href="/" aria-label={`${store.name} Kuyumculuk ana sayfa`}>
            {store.name.toLocaleUpperCase("tr-TR")}<span>{store.subtitle}</span>
          </Link>
          <nav className={styles.mainNav} aria-label="Ana menü">
            <Link href="/#kategoriler">Kategoriler</Link>
            <Link href="/#koleksiyon">Koleksiyon</Link>
            <Link href="/#iletisim">Mağaza</Link>
          </nav>
          {whatsapp ? (
            <a className={styles.headerAction} href={`https://wa.me/${whatsapp}`}>WhatsApp’tan yaz</a>
          ) : (
            <Link className={styles.headerAction} href="/#iletisim">Bize ulaşın</Link>
          )}
        </div>
      </header>
      {children}
      <footer className={styles.footer}>
        <Link href="/">{store.name} Kuyumculuk</Link>
        <Link href="/#iletisim">Mağaza iletişimi</Link>
        <Link href="/panel">Kuyumcu paneli</Link>
      </footer>
    </div>
  );
}
