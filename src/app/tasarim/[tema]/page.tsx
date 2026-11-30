import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StorefrontPreview } from "./storefront-preview";

export const metadata: Metadata = {
  title: "Lâl Vitrin · Ana sayfa tasarım önizlemesi",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return [{ tema: "petrol" }, { tema: "antrasit" }];
}

export default async function DesignPage({ params }: { params: Promise<{ tema: string }> }) {
  const { tema } = await params;
  if (tema !== "petrol" && tema !== "antrasit") notFound();
  return <StorefrontPreview theme={tema} />;
}
