import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Unknown URLs get the 404 page in their language. These run last, when no
  // file, page or endpoint matched. By then the proxy has added /en to English URLs.
  rewrites: async () => ({
    beforeFiles: [],
    afterFiles: [],
    fallback: [
      { source: "/pt-br/:path*", destination: "/pt-br/404" },
      { source: "/:path*", destination: "/en/404" },
    ],
  }),
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
