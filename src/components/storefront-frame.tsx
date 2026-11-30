import Link from "next/link";
import type { ReactNode } from "react";
import { store } from "@/lib/catalog";
import type { ShopSettings } from "@/lib/catalog-store";
import { SiteMenu } from "./site-menu";
import styles from "./storefront.module.css";

export function StorefrontFrame({ children, settings }: { children: ReactNode; settings: ShopSettings }) {
  return (
    <div className={`${styles.preview} ${styles.storefront}`}>
      <a className={styles.skip} href="#icerik">İçeriğe geç</a>
      {store.demo && <div className={styles.demoBar}>Örnek mağaza</div>}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <SiteMenu settings={settings} />
          <Link className={styles.wordmark} href="/" aria-label={`${store.name} Kuyumculuk ana sayfa`}>
            {store.name.toLocaleUpperCase("tr-TR")}<span>{store.subtitle}</span>
          </Link>
          {settings.whatsapp ? (
            <a className={styles.headerAction} href={`https://wa.me/${settings.whatsapp}`}>WhatsApp’tan yaz</a>
          ) : (
            <Link className={styles.headerAction} href="/#iletisim">Bize ulaşın</Link>
          )}
        </div>
      </header>
      {children}
      <footer className={styles.footer}>
        <Link href="/">{store.name} Kuyumculuk</Link>
        <Link href="/kvkk">KVKK</Link>
        <Link href="/panel">Kuyumcu paneli</Link>
      </footer>
    </div>
  );
}
