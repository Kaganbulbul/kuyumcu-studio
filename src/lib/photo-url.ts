export function productPhotoUrl(id: string, photoId: number, small = false) {
  return `/urun-fotografi/${id}?foto=${photoId}${small ? "&boyut=kucuk" : ""}`;
}
