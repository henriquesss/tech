// Like lib/content.ts, this file can be loaded by scripts, with plain Node.js.
import type { Locale } from "../i18n/routing.ts";
import { localePath } from "./alternates.ts";
import { localeCodes } from "./locales.ts";
import { loadPosts, type Post } from "./posts.ts";

export type ListedPost = Post & {
  /** The post's page, in the language it's written in. */
  href: string;
  /** Only on a post missing in the list's language: the language it's written in. */
  tag?: (typeof localeCodes)[Locale];
};

/**
 * The posts to list in one language, newest first. A post without a version in
 * that language is listed in the other one.
 */
export function listPosts(locale: Locale, posts = loadPosts()): ListedPost[] {
  const own = new Set(posts.filter((post) => post.locale === locale).map((post) => post.slug));
  return posts
    .filter((post) => post.locale === locale || !own.has(post.slug))
    .map((post) => ({
      ...post,
      href: localePath(post.locale, `/blog/${post.slug}`),
      ...(post.locale !== locale && { tag: localeCodes[post.locale] }),
    }));
}
