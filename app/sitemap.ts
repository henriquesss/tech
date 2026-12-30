import type { MetadataRoute } from "next";
import { routing, type Locale } from "@/i18n/routing";
import { pageAlternates } from "@/lib/alternates";
import { loadPosts, type Post } from "@/lib/posts";

// Pages that exist in every language. A new page must be added here, without its
// language prefix. Posts are added on their own.
const pathnames = ["/", "/blog"] as const;

// The same addresses and hreflang links as in the pages themselves.
function entry(locale: Locale, pathname: `/${string}`, available?: readonly Locale[]) {
  const { canonical, languages } = pageAlternates(locale, pathname, available);
  return { url: canonical, alternates: { languages } };
}

/** `posts` are published ones only, in both languages. */
export function sitemapEntries(posts: Post[]): MetadataRoute.Sitemap {
  return [
    ...pathnames.flatMap((pathname) => routing.locales.map((locale) => entry(locale, pathname))),
    ...posts.map(({ locale, slug }) => {
      const versions = posts.filter((post) => post.slug === slug);
      return entry(
        locale,
        `/blog/${slug}`,
        versions.map((post) => post.locale),
      );
    }),
  ];
}

// Drafts stay out, even in local development.
export default function sitemap() {
  return sitemapEntries(loadPosts(process.cwd(), false));
}
