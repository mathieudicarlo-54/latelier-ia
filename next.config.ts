import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{
      source: "/:path((?!api(?:/|$)|BingSiteAuth[.]xml$|google8e38d46fe4a0ea18[.]html$).*)",
      has: [{ type: "host", value: "latelier-ia[.]vercel[.]app" }],
      destination: "https://www.songevia.com/:path",
      permanent: true,
    }];
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
