import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import BlogPage from "@/app/[locale]/blog/page";
import PostPage from "@/app/[locale]/blog/[slug]/page";
import LocaleLayout from "@/app/[locale]/layout";
import HomePage from "@/app/[locale]/page";
import type { Locale } from "@/i18n/routing";
import { agentBrief } from "@/lib/leads";
import { messages } from "@/lib/messages";
import type { Post } from "@/lib/posts";

const current = vi.hoisted(() => ({ locale: "en" as Locale }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

vi.mock("@/lib/posts", () => {
  const post = (locale: Locale): Post => ({
    slug: "a-post",
    locale,
    date: "2026-11-04",
    title: `A post in ${locale}`,
    description: "About it",
    draft: false,
    body: "The text of the post, with [a link](https://example.com/).",
  });
  return { loadPosts: () => [post("en"), post("pt-br")] };
});

/** The page as a browser without JavaScript gets it: the HTML, with no script run. */
async function open(locale: Locale, page: () => Promise<ReactNode>) {
  current.locale = locale;
  const layout = await LocaleLayout({
    children: await page(),
    params: Promise.resolve({ locale }),
  });
  const html = await new Response((await prerender(layout)).prelude).text();
  const { document } = new JSDOM(html).window;
  for (const script of document.querySelectorAll("script")) script.remove();
  return document;
}

const post = () => PostPage({ params: Promise.resolve({ slug: "a-post" }) });

describe.each(["en", "pt-br"] as const)("without JavaScript, in %s (PRD §9)", (locale) => {
  const t = messages[locale];

  it("the home page has its text and the ways to get in touch", async () => {
    const document = await open(locale, HomePage);
    const text = document.body.textContent;
    for (const part of [t.hero.background, t.workWithMe.title, `A post in ${locale}`, agentBrief]) {
      expect(text).toContain(part);
    }
    const links = [...document.querySelectorAll("main a")].map((a) => a.getAttribute("href")!);
    for (const start of ["https://calendly.com/", "https://www.linkedin.com/", "mailto:"]) {
      expect(links.some((href) => href.startsWith(start)), start).toBe(true);
    }
  });

  it("the blog and a post have their text", async () => {
    expect((await open(locale, BlogPage)).querySelector("main")!.textContent).toContain(
      `A post in ${locale}`,
    );
    expect((await open(locale, post)).querySelector("main")!.textContent).toContain(
      "The text of the post, with a link.",
    );
  });

  it.each([
    ["home", HomePage],
    ["blog", BlogPage],
    ["post", post],
  ] as const)("every link on %s leads somewhere and nothing waits for a script", async (_, page) => {
    const document = await open(locale, page);
    const links = [...document.querySelectorAll("a")];
    expect(links.length).toBeGreaterThan(5);
    for (const link of links) {
      expect(link.getAttribute("href"), link.outerHTML).toMatch(/^(\/|#.|https:\/\/|mailto:)/);
    }
    // React leaves these behind when content is only shown by a script.
    expect(document.querySelector("template, [hidden], [style*='opacity:0']")).toBeNull();
  });
});
