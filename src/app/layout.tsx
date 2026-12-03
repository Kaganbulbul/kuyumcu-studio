import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Subsets of the Google Fonts files with Turkish letters, kept in the repo so the static demo uses the same fonts.
const cormorant = localFont({
  src: [
    { path: "../fonts/cormorant.woff2", weight: "300 700", style: "normal" },
    { path: "../fonts/cormorant-italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-cormorant",
  adjustFontFallback: "Times New Roman",
});
const montserrat = localFont({
  src: "../fonts/montserrat.woff2",
  weight: "300 700",
  variable: "--font-montserrat",
  adjustFontFallback: "Arial",
});

export const metadata: Metadata = { title: "Altınyuva Kuyumculuk & Mücevherat", description: "Yerel kuyumcular için bağımsız vitrin başlangıcı. Tüm ürünler temsili demodur.", robots: { index: false, follow: false } };
export default function RootLayout({children}: {children: React.ReactNode}) { return <html lang="tr" className={`${cormorant.variable} ${montserrat.variable}`}><body>{children}</body></html>; }
