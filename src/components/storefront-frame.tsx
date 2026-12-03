import Link from "next/link";
import type { ReactNode } from "react";
import { store } from "@/lib/catalog";
import { getSiteContent, listCategories, type ShopSettings } from "@/lib/catalog-store";
import { catalogHref } from "@/lib/catalog-filter";
import { isCampaignLive } from "@/lib/site-content";
import { AdminBar } from "./admin-bar";
import { Assistant } from "./assistant";
import { CampaignBar } from "./campaign-bar";
import { SiteMenu } from "./site-menu";
import styles from "./storefront.module.css";

function campaignHref(target: string) {
  if (target === "koleksiyon") return catalogHref();
  if (target === "cok-satanlar") return "/#cok-satanlar";
  return target.startsWith("kategori:") ? catalogHref(target.slice("kategori:".length)) : "";
}

export async function StorefrontFrame({ children, settings, productId, content }: {
  children: ReactNode;
  settings: ShopSettings;
  productId?: string;
  content?: Awaited<ReturnType<typeof getSiteContent>>;
}) {
  const { campaign, assistant } = content ?? await getSiteContent();
  const categories = await listCategories();
  return (
    <div className={`${styles.preview} ${styles.storefront}`}>
      <a className={styles.skip} href="#icerik">İçeriğe geç</a>
      <AdminBar productId={productId} />
      {isCampaignLive(campaign) && <CampaignBar messages={campaign.messages} href={campaignHref(campaign.target)} color={campaign.color} icon={campaign.icon} />}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <SiteMenu settings={settings} categories={categories} />
          <Link className={styles.wordmark} href="/" aria-label={`${store.fullName} ana sayfa`}>
            {store.name.toLocaleUpperCase("tr-TR")}<span>{store.subtitle.toLocaleUpperCase("tr-TR")}</span>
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
        <Link href="/">{store.fullName}</Link>
        <Link href="/kvkk">KVKK</Link>
        <Link href="/panel">Kuyumcu paneli</Link>
      </footer>
      {assistant.active && (
        <Assistant
          content={assistant}
          shop={{ whatsapp: settings.whatsapp, website: settings.website, address: settings.address, phone: settings.phone }}
          productId={productId ?? ""}
          categories={categories}
        />
      )}
    </div>
  );
}
