import type { Metadata } from "next";
import { connection } from "next/server";
import { StorefrontFrame } from "@/components/storefront-frame";
import styles from "@/components/storefront.module.css";
import { getShopSettings } from "@/lib/catalog-store";
import { kvkkDraftNotice, kvkkSections } from "@/lib/kvkk";

export const metadata: Metadata = { title: "KVKK aydınlatma metni · Altınyuva Kuyumculuk & Mücevherat" };

export default async function KvkkPage() {
  await connection();
  const settings = await getShopSettings();
  return (
    <StorefrontFrame settings={settings}>
      <main id="icerik" className={styles.legal}>
        <h1>KVKK aydınlatma metni</h1>
        <p className={styles.legalNotice} role="note">{kvkkDraftNotice}</p>
        {kvkkSections(settings, "barındırma hizmeti sağlayıcısıyla paylaşılır", true).map(({ title, paragraphs, items }) => (
          <section key={title}>
            <h2>{title}</h2>
            {paragraphs?.map((text) => <p key={text}>{text}</p>)}
            {items && <ul>{items.map((text) => <li key={text}>{text}</li>)}</ul>}
          </section>
        ))}
      </main>
    </StorefrontFrame>
  );
}
