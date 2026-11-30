import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Lâl — Kuyumcu Studio Demo", description: "Yerel kuyumcular için bağımsız vitrin başlangıcı. Tüm ürünler temsili demodur.", robots: { index: false, follow: false } };
export default function RootLayout({children}: {children: React.ReactNode}) { return <html lang="tr"><body>{children}</body></html>; }
