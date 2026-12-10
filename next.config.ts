import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    // Content is loaded from local typed data files until the source book arrives.
  },
};

export default nextConfig;
