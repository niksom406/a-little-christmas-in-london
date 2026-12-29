import type { NextConfig } from "next";

// STATIC_EXPORT=1 produces a static `out/` folder (used for quick previews).
// Vercel deploys work with or without it.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(process.env.STATIC_EXPORT ? { output: "export", assetPrefix: ".", images: { unoptimized: true } } : {}),
};

export default nextConfig;
