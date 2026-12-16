import type { NextConfig } from "next";

/**
 * In GitHub Codespaces the browser uses a forwarded address (<codespace>-3000.app.github.dev)
 * while the server sees localhost, so Next.js would reject Server Actions as cross-site.
 * Trust exactly this codespace's address, and nothing anywhere else.
 */
function codespaceOrigins(env = process.env): string[] {
  const name = env.CODESPACE_NAME;
  const domain = env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
  return name && domain ? [`${name}-${env.PORT ?? "3000"}.${domain}`] : [];
}

const nextConfig: NextConfig = {
  // Self-contained server in .next/standalone, used by the Dockerfile.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: { allowedOrigins: codespaceOrigins() },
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
