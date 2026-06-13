import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin the workspace root so Next ignores stray parent-dir lockfiles.
  turbopack: { root: path.resolve(__dirname) },
  // Self-contained server bundle for a small, reliable container image.
  output: "standalone",
  // Hide the dev overlay badge (keeps screenshots/portfolio clean).
  devIndicators: false,
};

export default nextConfig;
