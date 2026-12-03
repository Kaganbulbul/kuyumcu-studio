import { store } from "./catalog.ts";

/** Opens the shop in Google Maps. The shop name helps Maps pick the business listing at that address. */
export function mapsHref(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name} Kuyumculuk, ${address}`)}`;
}

export function instagramHref(handle: string) {
  return `https://www.instagram.com/${encodeURIComponent(handle)}/`;
}

/** Accepts "@name", "name" or a profile link and keeps only the user name. */
export function readInstagramHandle(value: string) {
  const handle = value.trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? handle : handle ? null : "";
}

export const clockIconPath = "M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 3.5V8H8M12 7.5V12l3 2";
