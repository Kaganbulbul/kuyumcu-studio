"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const refreshEveryMs = 15 * 1000;

/**
 * Keeps prices on an open page current: while the tab is visible the page re-renders on the
 * server every 15 seconds (which also reads the live quote), and at once when the visitor returns.
 * Client state such as scroll position, open menus and the chat is kept.
 */
export function PriceRefresher() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      last = Date.now();
      router.refresh();
    };
    const timer = setInterval(() => Date.now() - last >= refreshEveryMs - 500 && refresh(), 1000);
    const onVisible = () => Date.now() - last >= refreshEveryMs && refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [router]);
  return null;
}
