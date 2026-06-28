import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // yahoo-finance2 uses Node.js APIs; keep it external for Vercel serverless bundles
  serverExternalPackages: ["yahoo-finance2"],
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
