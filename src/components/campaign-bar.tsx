"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { campaignIcons, campaignTextColor } from "@/lib/site-content";
import styles from "./storefront.module.css";

const storageKey = "kampanya-kapali";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function readClosed() {
  try {
    return sessionStorage.getItem(storageKey) ?? "";
  } catch {
    return "";
  }
}

export function CampaignBar({ messages, href, color, icon }: { messages: string[]; href: string; color: string; icon: string }) {
  // A changed campaign shows again even if the previous one was closed.
  const signature = messages.join("\n") + href;
  const closed = useSyncExternalStore(subscribe, readClosed, () => "");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (messages.length < 2 || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % messages.length), 5000);
    return () => clearInterval(timer);
  }, [messages.length, paused]);

  if (closed === signature) return null;
  const close = () => {
    try {
      sessionStorage.setItem(storageKey, signature);
    } catch {
      // Storage can be blocked. The bar then stays open.
    }
    listeners.forEach((listener) => listener());
  };
  const message = messages[index % messages.length];

  return (
    <aside className={styles.campaign} style={{ background: color, color: campaignTextColor(color) }} aria-label="Kampanya" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {messages.length > 1 && (
        <button type="button" className={styles.campaignArrow} aria-label="Önceki duyuru" onClick={() => setIndex((index + messages.length - 1) % messages.length)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
        </button>
      )}
      <p key={message}>{campaignIcons[icon] && <svg viewBox="0 0 24 24" aria-hidden="true"><path d={campaignIcons[icon].path} /></svg>}{href ? <Link href={href}>{message}</Link> : message}</p>
      {messages.length > 1 && (
        <button type="button" className={styles.campaignArrow} aria-label="Sonraki duyuru" onClick={() => setIndex((index + 1) % messages.length)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
        </button>
      )}
      <button type="button" className={styles.campaignClose} aria-label="Duyuruyu kapat" onClick={close}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
    </aside>
  );
}
