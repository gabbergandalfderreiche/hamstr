import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The Base Account SDK's Node entry pulls in Coinbase's CDP SDK, which lazy-imports optional
  // packages we don't use. Loading them from node_modules at runtime avoids bundling those imports.
  serverExternalPackages: ["@base-org/account", "@coinbase/cdp-sdk"],
  // Preisvergleich (Demo): statische Seite in public/preisvergleich/, gebaut im Projekt "hamstere".
  // Next liefert index.html in Unterordnern nicht von selbst aus, darum diese Weiterleitung.
  // Nobody may show our pages inside their own site (click traps on the deposit and withdraw buttons).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/preisvergleich", destination: "/preisvergleich/index.html" },
      { source: "/preisvergleich/mode", destination: "/preisvergleich/mode/index.html" },
      // Hamstr Games: statische Spiele in public/games/ (Übersicht + HODL BOOM).
      { source: "/games", destination: "/games/index.html" },
      { source: "/games/hodl-boom", destination: "/games/hodl-boom/index.html" },
      { source: "/games/tanks", destination: "/games/tanks/index.html" },
      { source: "/games/rekt-burger", destination: "/games/rekt-burger/index.html" },
      { source: "/games/candle-runner", destination: "/games/candle-runner/index.html" },
      { source: "/games/stampede", destination: "/games/stampede/index.html" },
      { source: "/games/lightning-swing", destination: "/games/lightning-swing/index.html" },
      { source: "/games/mine-shaft", destination: "/games/mine-shaft/index.html" },
      { source: "/games/whale-up", destination: "/games/whale-up/index.html" },
      // Mobileria Migena: statische Seite eines Küchenladens in public/migena/.
      { source: "/migena", destination: "/migena/index.html" },
      // Besucherzahlen aller Hamstr-Seiten (Login nötig), zählt über public/hs.js.
      { source: "/admin", destination: "/admin/index.html" },
      { source: "/games/shop", destination: "/games/shop/index.html" },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
