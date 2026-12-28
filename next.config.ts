import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Loads its own WebAssembly files, so it can't be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
