/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  reactStrictMode: false,
  async redirects() {
    return [
      { source: "/shop-with-sidebar", destination: "/shop", permanent: true },
      { source: "/category/:slug", destination: "/shop/:slug", permanent: true },
    ];
  },
  async headers() {
    // browsers must always check for a newer service worker
    return [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] }];
  },
  outputFileTracingIncludes: {
    "/**": ["./app/lib/local-db/data/**/*.json"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "fdn2.gsmarena.com" },
      { protocol: "https", hostname: "cdn-img.oraimo.com" },
      { protocol: "https", hostname: "placehold.co" },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  turbopack: {
    resolveExtensions: [".mdx", ".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"],
  },
};

module.exports = nextConfig;
