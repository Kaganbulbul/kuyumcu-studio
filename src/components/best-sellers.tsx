"use client";

import { useRef, type ReactNode } from "react";
import styles from "./storefront.module.css";

export function BestSellersRail({ children, label }: { children: ReactNode; label: string }) {
  const rail = useRef<HTMLDivElement>(null);
  const move = (direction: number) => {
    const element = rail.current;
    if (!element) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: still ? "auto" : "smooth" });
  };

  return (
    <div className={styles.railWrap}>
      <div className={styles.rail} ref={rail} role="group" aria-label={label} tabIndex={0}>{children}</div>
      <div className={styles.railArrows}>
        <button type="button" className={styles.iconButton} aria-label="Önceki ürünler" onClick={() => move(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
        </button>
        <button type="button" className={styles.iconButton} aria-label="Sonraki ürünler" onClick={() => move(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
        </button>
      </div>
    </div>
  );
}
