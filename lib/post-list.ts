import type { Locale } from "@/i18n/routing";
import { localePath } from "@/lib/alternates";
import { localeCodes } from "@/lib/locales";
import { loadPosts, type Post } from "@/lib/posts";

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
