import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This POC is client-state heavy (Zustand + localStorage). Cache Components /
  // Instant Navigation prerender checks conflict with TanStack Table's
  // development Date.now() memo timing and similar client libraries.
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
