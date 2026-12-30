import type { Locale } from "@/i18n/routing";
import { pageAlternates, siteUrl } from "./alternates";
import { githubUrl, linkedinUrl } from "./links";
import { messages } from "./messages";
import { imageUrl } from "./open-graph";
import type { Post } from "./posts";

/** Lucas, as schema.org describes a person. The same `@id` everywhere means the same person. */
const person = (locale: Locale) => ({
  "@type": "Person",
  "@id": `${siteUrl}/#person`,
  name: messages[locale].site.name,
  url: siteUrl,
});

/** Structured data of the home page (PRD §7.2). */
export const personData = (locale: Locale) => ({
  "@context": "https://schema.org",
  ...person(locale),
  description: messages[locale].hero.availability,
  sameAs: [linkedinUrl, githubUrl],
});

/** Structured data of a post (PRD §7.2). */
export function blogPostingData(post: Post) {
  const { locale, title, description, date, updated, tags, cover } = post;
  const pathname = `/blog/${post.slug}` as const;
  const url = pageAlternates(locale, pathname).canonical;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description,
    url,
    mainEntityOfPage: url,
    image: imageUrl({ locale, pathname, cover }),
    datePublished: date,
    dateModified: updated ?? date,
    inLanguage: locale,
    keywords: tags,
    author: person(locale),
  };
}
