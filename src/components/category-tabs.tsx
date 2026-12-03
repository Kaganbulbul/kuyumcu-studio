"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { catalogHref } from "@/lib/catalog-filter";
import { categoryTabs } from "@/lib/categories";
import styles from "./storefront.module.css";

export function CategoryTabs({ categories, category, query }: { categories: string[]; category: string; query: string }) {
  const nav = useRef<HTMLElement>(null);

  // On narrow screens the row scrolls sideways, so keep the chosen category in view.
  useEffect(() => {
    const active = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (!nav.current || !active) return;
    nav.current.scrollLeft = active.offsetLeft - (nav.current.clientWidth - active.offsetWidth) / 2;
  }, [category]);

  return (
    <nav ref={nav} className={styles.filters} aria-label="Koleksiyon kategorileri">
      {categoryTabs(categories).map((item) => (
        <Link key={item} href={catalogHref(item, query)} aria-current={item === category ? "true" : undefined}>
          {item || "Tümü"}
        </Link>
      ))}
    </nav>
  );
}
