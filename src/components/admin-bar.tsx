import Link from "next/link";
import { isPanelSignedIn } from "@/lib/panel-auth";
import styles from "./storefront.module.css";

export async function AdminBar({ productId }: { productId?: string }) {
  if (!(await isPanelSignedIn())) return null;
  return (
    <nav className={styles.adminBar} aria-label="Mağaza yönetimi">
      <Link href="/panel">Panel</Link>
      {productId && <Link href={`/panel?urun=${productId}`}>Bu ürünü düzenle</Link>}
      <Link href="/panel?urun=yeni">Ürün ekle</Link>
      <Link href="/panel?bolum=kampanya">Kampanya</Link>
      <Link href="/panel?bolum=cok-satanlar">Çok satanlar</Link>
      <Link href="/panel?bolum=vitrin">Ana sayfa</Link>
      <Link href="/panel?bolum=whatsapp">WhatsApp</Link>
      <Link href="/panel?bolum=magaza">Mağaza</Link>
    </nav>
  );
}
