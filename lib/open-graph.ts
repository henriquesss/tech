import type { Metadata } from "next";
import type { Locale } from "@/i18n/routing";
import { siteUrl } from "./alternates";
import { messages } from "./messages";

export const imageSize = { width: 1200, height: 630 };

/** Title and description of the pages that aren't posts, by address without language prefix. */
export function pageTexts(locale: Locale) {
  const { site, hero, writing, notFound } = messages[locale];
  return {
    "/": { title: site.name, description: hero.availability },
    "/blog": { title: writing.title, description: writing.description },
    "/404": { title: notFound.title, description: notFound.text },
  };
}

/** Where app/og serves the generated image of a page. */
export const imagePath = (locale: Locale, pathname: `/${string}`) =>
  `/og/${locale}${pathname === "/" ? "/home" : pathname}.png`;

type Page = {
  locale: Locale;
  /** Without language prefix, such as "/blog". */
  pathname: `/${string}`;
  title: string;
  description: string;
  /** The canonical URL. The 404 page has none. */
  url?: string;
  /** The cover of a post, used instead of a generated image. */
  cover?: string;
};

/** Full address of a page's image: its cover, or else the generated one. */
export const imageUrl = ({ locale, pathname, cover }: Pick<Page, "locale" | "pathname" | "cover">) =>
  cover ? new URL(cover, siteUrl).href : siteUrl + imagePath(locale, pathname);

/**
 * Open Graph tags of a page. Every page must return this from its own
 * `generateMetadata`. Addresses are full, as apps that show links require.
 */
export function pageOpenGraph({ locale, pathname, title, description, url, cover }: Page) {
  return {
    type: "website",
    siteName: messages[locale].site.name,
    locale: locale === "pt-br" ? "pt_BR" : "en_US",
    title,
    description,
    url,
    // The size of a cover isn't known.
    images: [
      { url: imageUrl({ locale, pathname, cover }), alt: title, ...(cover ? {} : imageSize) },
    ],
  } satisfies Metadata["openGraph"];
}
