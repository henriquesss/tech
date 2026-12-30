import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Serves /blog from app/[locale]/blog as English, and redirects /en/blog to /blog.
export default createMiddleware(routing);

export const config = {
  // Everything except the API, Next.js and Vercel internals, and files such as
  // /AGENTS.md or /sitemap.xml.
  matcher: "/((?!api/|_next/|_vercel/|.*\\..*).*)",
};
