import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import BlogPage, { generateMetadata } from "@/app/[locale]/blog/page";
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

const post = (slug: string, locale: Locale): Post => ({
  slug,
  locale,
  date: "2026-11-04",
  title: `${slug} in ${locale}`,
  description: "What it says",
  draft: false,
  body: "Hello",
});

async function open(posts: Post[], locale: Locale = "en") {
  current.posts = posts;
  current.locale = locale;
  const html = await new Response((await prerender(<BlogPage />)).prelude).text();
  return new JSDOM(html).window.document;
}

const rows = async (posts: Post[], locale?: Locale) => [
  ...(await open(posts, locale)).querySelectorAll("main ul > li"),
];

describe("blog index (PRD §6.4)", () => {
  it.each([
    ["en", "Writing", "https://henriques.tech/blog"],
    ["pt-br", "Textos", "https://henriques.tech/pt-br/blog"],
  ] as const)("has its title and address in %s", async (locale, title, canonical) => {
    const document = await open([post("a", "en")], locale);
    expect([...document.querySelectorAll("h1")].map((h1) => h1.textContent)).toEqual([title]);
    expect(await generateMetadata()).toMatchObject({
      title: `${title} — Lucas Henriques`,
      alternates: { canonical },
    });
  });

  it.each([
    ["en", "/pt-br/blog"],
    ["pt-br", "/blog"],
  ] as const)("links from %s to the index in the other language", async (locale, href) => {
    const document = await open([], locale);
    expect(document.querySelector("header nav a")!.getAttribute("href")).toBe(href);
  });

  it("lists every post in order, each row linking to its post", async () => {
    const slugs = ["e", "d", "c", "b", "a"];
    const all = await rows(slugs.map((slug) => post(slug, "en")));
    expect(all.map((row) => row.querySelector(".type-body")!.textContent)).toEqual(
      slugs.map((slug) => `${slug} in en`),
    );
    expect(all.map((row) => row.querySelector("a")!.getAttribute("href"))).toEqual(
      slugs.map((slug) => `/blog/${slug}`),
    );
  });

  it("has an icon hidden from screen readers and an arrow, as in the layout", async () => {
    const [row] = await rows([post("a", "en")]);
    const link = row.querySelector("a.group\\/link")!;
    expect(link.firstElementChild!.getAttribute("aria-hidden")).toBe("true");
    expect(link.firstElementChild!.querySelector("svg")).not.toBeNull();
    expect(link.lastElementChild!.querySelector("svg")).not.toBeNull();
  });

  it.each(["en", "pt-br"] as const)("shows dates as DD.MM.YY in <time> in %s", async (locale) => {
    const [row] = await rows([post("a", locale)], locale);
    const time = row.querySelector(".type-mono-label > time")!;
    expect(time.textContent).toBe("04.11.26");
    expect(time.getAttribute("datetime")).toBe("2026-11-04");
  });

  it.each([
    ["en", "pt-br", "PT", "/pt-br/blog/only"],
    ["pt-br", "en", "EN", "/blog/only"],
  ] as const)("tags an untranslated post in the %s list", async (locale, other, tag, href) => {
    const [only, both, ...rest] = await rows(
      [post("only", other), post("both", "en"), post("both", "pt-br")],
      locale,
    );
    expect(rest).toEqual([]);

    expect(only.querySelector(".type-mono-label")!.firstElementChild!.textContent).toBe(tag);
    expect(only.querySelector("time")!.textContent).toBe("04.11.26");
    expect(only.querySelector("a")!.getAttribute("href")).toBe(href);
    expect(only.querySelector("a")!.getAttribute("hreflang")).toBe(other);
    // Screen readers read the title in its own language.
    expect(only.querySelector(`[lang=${other}]`)!.textContent).toBe(`only in ${other}`);

    expect(both.querySelector(".type-mono-label")!.textContent).toBe("04.11.26");
    expect(both.querySelector("[lang], [hreflang]")).toBeNull();
    expect(both.textContent).toContain(`both in ${locale}`);
  });

  it.each([
    ["en", "No posts yet."],
    ["pt-br", "Nenhum texto por enquanto."],
  ] as const)("shows a short message without posts in %s", async (locale, message) => {
    const main = (await open([], locale)).querySelector("main")!;
    expect(main.querySelector("p")!.textContent).toBe(message);
    expect(main.querySelector("ul")).toBeNull();
    expect((await open([post("a", "en")], locale)).body.textContent).not.toContain(message);
  });
});
