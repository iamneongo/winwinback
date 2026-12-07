import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permit the configured backend tunnel to load dev assets during OAuth tests.
  // This does not add wildcard hosts or affect production access rules.
  allowedDevOrigins: process.env.NODE_ENV === "development" && process.env.BETTER_AUTH_URL
    ? [new URL(process.env.BETTER_AUTH_URL).hostname]
    : [],
  // Server runtime (not static export) — required for the database-backed
  // dashboard, auth, affiliate redirects and webhooks.
  output: "standalone",
  outputFileTracingExcludes: { "/*": ["./.env*", "./.article-studio-backups/**/*", "./storage/**/*"] },
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
  async headers() {
    return [{ source: "/sw.js", headers: [
      { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
      { key: "Content-Type", value: "application/javascript; charset=utf-8" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ] }];
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
