import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { keepPricesFresh } from "@/lib/quote-refresh";
import { products as demoProducts } from "@/lib/catalog";
import { listCatalogProducts } from "@/lib/catalog-store";
import { formatSpecs } from "@/lib/format-specs";
import { productPhotoUrl } from "@/lib/photo-url";
import { StorefrontPreview } from "./storefront-preview";

export const metadata: Metadata = {
  title: "Lâl Vitrin · Ana sayfa tasarım önizlemesi",
  robots: { index: false, follow: false },
};

const previewCategories = ["Bilezik", "Gram altın", "Sarrafiye grubu", "Kelepçe"];

export default async function DesignPage({ params }: { params: Promise<{ tema: string }> }) {
  const { tema } = await params;
  if (tema !== "petrol" && tema !== "antrasit") notFound();
  await connection();
  await keepPricesFresh();
  const catalog = await listCatalogProducts();
  const products = previewCategories.map((category) => catalog.find((product) => product.category === category))
    .filter((product) => product !== undefined)
    .map(({ id, name, category, photoIds, ...specs }) => ({
      id, name, category, detail: formatSpecs(specs),
      image: photoIds.length ? productPhotoUrl(id, photoIds[0], true)
        : demoProducts.some((product) => product.id === id) ? `/tasarim/demo-urun/${id}.webp` : "",
    }));
  return <StorefrontPreview theme={tema} products={products} />;
}
