// Like lib/content.ts, this file can be loaded by scripts, with plain Node.js.
import { defineRouting } from "next-intl/routing";
import { locales } from "../lib/locales.ts";

/*
 * Languages, PRD §6.10. English has no URL prefix and Portuguese is /pt-br.
 *
 * Visitors and crawlers always get the page they asked for, so nothing about
 * the browser (language header or a cookie) may change the language.
 */
export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
  localeCookie: false,
  // The proxy can't know which posts are translated. Each page sets its own
  // links with `pageAlternates` instead.
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
