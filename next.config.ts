import type { NextConfig } from "next";

const apiPort = process.env.APP_PORT || "3061";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/server/:path*",
        destination: `http://127.0.0.1:${apiPort}/server/:path*`,
      },
    ];
  },
};

export default nextConfig;
