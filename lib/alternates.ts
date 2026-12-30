// Like lib/content.ts, this file can be loaded by scripts, with plain Node.js.
import type { Metadata } from "next";
import { routing, type Locale } from "../i18n/routing.ts";

export const siteUrl = "https://henriques.tech";

/** The address of a page in one language: "/blog" in Portuguese is "/pt-br/blog". */
export function localePath(locale: Locale, pathname: `/${string}`) {
  if (locale === routing.defaultLocale) return pathname;
  return `/${locale}${pathname === "/" ? "" : pathname}`;
}

const pageUrl = (locale: Locale, pathname: `/${string}`) =>
  `${siteUrl}${localePath(locale, pathname)}`;

/**
 * Canonical URL and hreflang links of a page. Every page must return this from
 * its own `generateMetadata`: set in the layout, all pages would share one URL.
 *
 * `pathname` has no language prefix, such as "/blog". `available` lists the
 * languages the page exists in, for posts without a translation.
 */
export function pageAlternates(
  locale: Locale,
  pathname: `/${string}`,
  available: readonly Locale[] = routing.locales,
) {
  const languages: Record<string, string> = Object.fromEntries(
    available.map((language) => [language, pageUrl(language, pathname)]),
  );
  // For people whose language isn't in the list.
  if (available.includes(routing.defaultLocale)) {
    languages["x-default"] = pageUrl(routing.defaultLocale, pathname);
  }
  return { canonical: pageUrl(locale, pathname), languages } satisfies Metadata["alternates"];
}
