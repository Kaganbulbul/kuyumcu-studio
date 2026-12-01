import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    localPatterns: [
      { pathname: "/tasarim/**", search: "" },
      { pathname: "/vitrin-gorseli/*", search: "" },
    ],
  },
  experimental: {
    // Save first-time visitors a render-blocking stylesheet request.
    inlineCss: true,
    // Fully prefetched product pages carry prices, so reuse them only briefly.
    staleTimes: { static: 30 },
    // Panel photo uploads: several phone photos at once.
    serverActions: { bodySizeLimit: "30mb" },
  },
};

export default nextConfig;
