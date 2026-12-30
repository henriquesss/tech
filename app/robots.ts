import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/alternates";

// One rule for all crawlers, search and AI alike. A group for a named crawler would
// replace this one for it, so it would have to block /api/ again.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
