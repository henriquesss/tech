import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import PostPage from "@/app/[locale]/blog/[slug]/page";
import HomePage from "@/app/[locale]/page";
import type { Locale } from "@/i18n/routing";
import { messages } from "@/lib/messages";
import type { Post } from "@/lib/posts";

const current = vi.hoisted(() => ({ locale: "en" as Locale, posts: [] as Post[] }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

// Reading, sorting and hiding drafts are covered in posts.test.ts.
vi.mock("@/lib/posts", () => ({ loadPosts: () => current.posts }));

const site = "https://henriques.tech";
const post = (locale: Locale, more: Partial<Post> = {}): Post => ({
  slug: "a",
  locale,
  date: "2026-11-04",
  title: `Title in ${locale}`,
  description: `About it in ${locale}`,
  draft: false,
  body: "Hello",
  ...more,
});

/** The structured data in the HTML of a page, which must have exactly one block. */
async function embedded(page: ReactNode) {
  const html = await new Response((await prerender(page)).prelude).text();
  const { document } = new JSDOM(html).window;
  const blocks = document.querySelectorAll('script[type="application/ld+json"]');
  expect(blocks).toHaveLength(1);
  return JSON.parse(blocks[0].textContent!);
}

async function openPost(item: Post) {
  current.locale = item.locale;
  current.posts = [item];
  return embedded(await PostPage({ params: Promise.resolve({ slug: item.slug }) }));
}

const person = {
  "@type": "Person",
  "@id": `${site}/#person`,
  name: "Lucas Henriques",
  url: site,
};

describe("structured data (PRD §7.2)", () => {
  it.each(["en", "pt-br"] as const)("describes Lucas on the home page in %s", async (locale) => {
    current.locale = locale;
    current.posts = [];
    expect(await embedded(<HomePage />)).toEqual({
      "@context": "https://schema.org",
      ...person,
      description: messages[locale].hero.availability,
      sameAs: ["https://www.linkedin.com/in/lucas-henriques/", "https://github.com/henriquesss"],
    });
  });

  it.each([
    ["en", `${site}/blog/a`],
    ["pt-br", `${site}/pt-br/blog/a`],
  ] as const)("describes a post in %s", async (locale, url) => {
    expect(await openPost(post(locale))).toEqual({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: `Title in ${locale}`,
      description: `About it in ${locale}`,
      url,
      mainEntityOfPage: url,
      image: `${site}/og/${locale}/blog/a.png`,
      datePublished: "2026-11-04",
      dateModified: "2026-11-04",
      inLanguage: locale,
      author: person,
    });
  });

  it("includes a post's update, tags and cover", async () => {
    const more = { updated: "2026-12-12", tags: ["ai", "process"], cover: "/images/a.jpg" };
    expect(await openPost(post("en", more))).toMatchObject({
      datePublished: "2026-11-04",
      dateModified: "2026-12-12",
      keywords: ["ai", "process"],
      image: `${site}/images/a.jpg`,
    });
  });

  it("keeps text that looks like HTML inside the block", async () => {
    const title = '</script><script>alert(1)</script> <!-- & "quotes"';
    expect((await openPost(post("en", { title }))).headline).toBe(title);
  });
});
