"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { catalogHref, matchesCatalogQuery } from "@/lib/catalog-filter";
import type { CatalogProduct, ShopSettings } from "@/lib/catalog-store";
import { store } from "@/lib/catalog";
import { categoryTabs } from "@/lib/categories";
import { formatPrice } from "@/lib/format-price";
import { formatSpecs } from "@/lib/format-specs";
import { instagramHref, mapsHref } from "@/lib/shop-links";
import { ProductImage } from "./product-image";
import styles from "./storefront.module.css";

export function SiteMenu({ settings, categories }: { settings: ShopSettings; categories: string[] }) {
  const menu = useRef<HTMLDialogElement>(null);
  const closeMenu = () => menu.current?.close();

  return (
    <div className={styles.headerTools}>
      <button type="button" className={styles.iconButton} aria-label="Menüyü aç" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
      </button>
      <ProductSearch categories={categories} />

      <dialog ref={menu} className={styles.drawer} aria-label="Menü" onClick={(event) => event.target === event.currentTarget && closeMenu()}>
        <div className={styles.drawerBody}>
          <div className={styles.drawerTop}>
            {/* A full page load, so the visitor starts from the top as on a first visit. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the reload is intended */}
            <a className={styles.drawerHome} href="/">Ana Sayfa</a>
            <button type="button" className={styles.iconButton} aria-label="Menüyü kapat" onClick={closeMenu}><CloseIcon /></button>
          </div>
          <h2 id="menu-title" className={styles.drawerHeading}>Koleksiyon</h2>
          <nav aria-labelledby="menu-title">
            <ul className={styles.drawerList}>
              {categoryTabs(categories).map((category) => (
                <li key={category}><Link href={catalogHref(category)} onClick={closeMenu}>{category || "Tümü"}</Link></li>
              ))}
            </ul>
          </nav>
          <section aria-labelledby="menu-store">
            <h2 id="menu-store">Mağazamız</h2>
            <p className={styles.drawerSlogan}>{store.slogan}</p>
            <h3>Konum</h3>
            {settings.address ? (
              <p>{settings.address}<br /><a className={styles.drawerMap} href={mapsHref(settings.address)} target="_blank" rel="noreferrer"><PinIcon />Google Haritalar’da aç</a></p>
            ) : <p>Mağaza adresi henüz eklenmedi.</p>}
            <h3>İletişim</h3>
            {settings.phone && <p><a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone}</a></p>}
            {settings.whatsapp && <p><a href={`https://wa.me/${settings.whatsapp}`}>WhatsApp’tan yaz</a></p>}
            {settings.email && <p><a href={`mailto:${settings.email}`}>{settings.email}</a></p>}
            {!settings.phone && !settings.whatsapp && !settings.email && <p>İletişim numarası henüz eklenmedi.</p>}
            {settings.instagram && (
              <>
                <h3>Bizi takip edin</h3>
                <p><a className={styles.drawerMap} href={instagramHref(settings.instagram)} target="_blank" rel="noreferrer"><InstagramIcon />@{settings.instagram}</a></p>
              </>
            )}
          </section>
          <Link className={styles.drawerLegal} href="/kvkk" onClick={closeMenu}>KVKK aydınlatma metni</Link>
        </div>
      </dialog>
    </div>
  );
}

function ProductSearch({ categories }: { categories: string[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [products, setProducts] = useState<CatalogProduct[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const request = new AbortController();
    fetch("/api/products", { signal: request.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error(String(response.status))))
      .then((body: { products: CatalogProduct[] }) => {
        setProducts(body.products);
        setFailed(false);
      })
      .catch(() => !request.signal.aborted && setFailed(true));
    return () => request.abort();
  }, [open]);

  const close = () => dialog.current?.close();
  const term = query.trim();
  const results = term && products ? products.filter((product) =>
    matchesCatalogQuery([product.name, product.category, product.material, product.description], term),
  ) : [];
  const status = failed ? "Ürünler yüklenemedi. Aramak için Enter’a bas."
    : !term ? "Ürün adı veya çeşidi yaz."
      : !products ? "Ürünler yükleniyor."
        : results.length ? `${results.length} ürün bulundu` : "Aramana uygun ürün bulunamadı.";

  return (
    <>
      <button type="button" className={styles.iconButton} aria-label="Ürün ara" aria-haspopup="dialog" onClick={() => { dialog.current?.showModal(); setOpen(true); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 5 5" /></svg>
      </button>
      <dialog ref={dialog} className={styles.searchPanel} aria-label="Ürün ara" onClose={() => { setOpen(false); setQuery(""); }} onClick={(event) => event.target === event.currentTarget && close()}>
        <div className={styles.searchBody}>
          <form className={styles.searchTop} action="/#koleksiyon" method="get" role="search">
            <label className={styles.srOnly} htmlFor="site-search">Ürün ara</label>
            <input id="site-search" type="search" name="q" autoComplete="off" maxLength={80} placeholder="Ürün ara" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
            <button type="button" className={styles.iconButton} aria-label="Aramayı kapat" onClick={close}><CloseIcon /></button>
          </form>
          <p className={styles.searchStatus} role="status">{status}</p>
          {term && products && !results.length && (
            <div className={styles.searchSuggestions}>
              <p className={styles.suggestionTitle}>Bunlara göz atabilirsin:</p>
              <ul className={styles.suggestions}>
                {categories.filter((name) => products.some((product) => product.category === name)).slice(0, 6).map((name) => (
                  <li key={name}><Link href={catalogHref(name)} onClick={close}>{name}</Link></li>
                ))}
              </ul>
            </div>
          )}
          <ul className={styles.searchResults}>
            {results.map((product) => (
              <li key={product.id}>
                <Link href={`/urun/${product.id}`} onClick={close}>
                  <span className={styles.searchThumb}><ProductImage {...product} /></span>
                  <span>
                    <strong>{product.name}</strong>
                    <small>{[product.category, formatSpecs(product)].filter(Boolean).join(" · ")}</small>
                  </span>
                  <span className={styles.searchPrice}>{product.priceKurus === null ? "Fiyat sorunuz." : formatPrice(product.priceKurus)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}

function CloseIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" /></svg>;
}

function PinIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></svg>;
}

function InstagramIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.2 6.8h.01" /></svg>;
}
