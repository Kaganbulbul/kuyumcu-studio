export function productPhotoUrl(id: string, photoId: number, size: boolean | "mobile" | "tile" = false) {
  const variant = size === "tile" ? "&boyut=mini" : size === "mobile" ? "&boyut=orta" : size ? "&boyut=kucuk" : "";
  return `/urun-fotografi/${id}?foto=${photoId}${variant}`;
}
