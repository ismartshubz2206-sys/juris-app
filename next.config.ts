import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel produces its own deployment output; `standalone` is only needed when
  // self-hosting (npm run build:standalone + scripts/start-juris-backend.cmd).
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
