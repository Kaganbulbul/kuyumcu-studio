export function productWhatsApp(phone: string, website: string, id: string, name: string) {
  if (!phone) return null;
  const url = new URL(`https://wa.me/${phone}`);
  const link = website ? new URL(`/urun/${encodeURIComponent(id)}`, website).href : "";
  const message = [`Merhaba, ${name} ürünü hakkında bilgi alabilir miyim?`, link]
    .filter(Boolean).join("\n");
  url.searchParams.set("text", message);
  return url.href;
}
