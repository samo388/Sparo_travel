import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@sparo/ui"],
  images: {
    qualities: [65, 75],
    deviceSizes: [360, 480, 640, 768, 960, 1200, 1536, 1920, 2560, 3840],
  },
  async redirects() {
    return [{ source: "/", destination: "/en", permanent: false }];
  },
};

export default config;
