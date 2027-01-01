import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@sparo/ui"],
  async redirects() {
    return [{ source: "/", destination: "/en", permanent: false }];
  },
};

export default config;
