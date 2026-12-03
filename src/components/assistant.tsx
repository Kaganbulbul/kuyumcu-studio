"use client";

import { useEffect, useRef } from "react";
import type { CatalogProduct } from "@/lib/catalog-store";
import type { ChatData } from "@/lib/chat-engine";
import { formatPrice } from "@/lib/format-price";
import { formatSpecs } from "@/lib/format-specs";
import { productPhotoUrl } from "@/lib/photo-url";
import { fillReply, type AssistantContent } from "@/lib/site-content";
import styles from "./storefront.module.css";

type AssistantProps = {
  content: AssistantContent;
  shop: { whatsapp: string; website: string; address: string; phone: string };
  productId: string;
  categories: string[];
};

async function loadProducts() {
  const response = await fetch("/api/products");
  if (!response.ok) throw new Error(String(response.status));
  const body: { products: CatalogProduct[] } = await response.json();
  return body.products.map((product) => ({
    id: product.id, name: product.name, category: product.category, material: product.material,
    specs: formatSpecs(product), priceKurus: product.priceKurus, href: `/urun/${product.id}`,
    price: product.priceKurus === null ? "mağazaya sorunuz" : formatPrice(product.priceKurus),
    image: product.photoIds.length ? productPhotoUrl(product.id, product.photoIds[0], true) : "",
  }));
}

export function Assistant({ content, shop, productId, categories }: AssistantProps) {
  const root = useRef<HTMLDivElement>(null);
  // The page refreshes every 15 seconds and brings equal props as new objects;
  // the chat is set up again only when their content changes.
  const setup = JSON.stringify({ content, shop, productId, categories });
  useEffect(() => {
    const { content, shop, productId, categories }: AssistantProps = JSON.parse(setup);
    let active = true;
    void import("@/lib/chat-widget").then(({ mountChat }) => {
      if (!active || !root.current) return;
      const replies = content.replies.map((reply) => ({ ...reply, answer: fillReply(reply.answer, shop) }));
      mountChat(root.current, {
        classes: styles,
        greeting: content.greeting,
        questions: content.replies.map((reply) => reply.question),
        load: async (): Promise<ChatData> => ({ greeting: content.greeting, fallback: content.fallback, replies, categories, products: await loadProducts() }),
        productId, whatsapp: shop.whatsapp, website: shop.website, kvkkHref: "/kvkk",
        record: async (name, requested) => {
          // Keeps running while WhatsApp takes over the screen.
          await fetch("/api/talep", {
            method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, productId: requested }),
          });
        },
      });
    });
    return () => { active = false; };
  }, [setup]);
  return <div className={styles.assistant} ref={root} />;
}
