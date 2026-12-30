import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/[locale]/page";
import type { Locale } from "@/i18n/routing";
import type { Work } from "@/lib/content";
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

vi.mock("@/lib/content", () => {
  const text = { en: "Work", "pt-br": "Work" };
  const work: Work = {
    id: "work",
    variant: "compact",
    title: text,
    description: text,
    label: text,
    published: true,
  };
  return { works: [work], resources: [] };
});

const post = (slug: string, date: string, locale: Locale = "en"): Post => ({
  slug,
  locale,
  date,
  title: `${slug} in ${locale}`,
  description: "What it says",
  draft: false,
  body: "Hello",
});

// Newest first, as loadPosts returns them.
const four = [
  post("d", "2026-11-14"),
  post("c", "2026-10-22"),
  post("b", "2026-09-14"),
  post("a", "2026-08-01"),
];

async function home(posts: Post[], locale: Locale = "en") {
  current.posts = posts;
  current.locale = locale;
  const html = await new Response((await prerender(<HomePage />)).prelude).text();
  return new JSDOM(html).window.document;
}

/** The row of each post, as rendered on the home page. */
const rows = async (posts: Post[], locale?: Locale) => [
  ...(await home(posts, locale)).querySelectorAll("section[aria-labelledby=writing] > ul > li"),
];

const titles = (all: Element[]) => all.map((row) => row.querySelector(".type-body")!.textContent);

describe("Writing (PRD §6.4)", () => {
  it.each([
    ["en", "Writing"],
    ["pt-br", "Textos"],
  ] as const)("sits between Selected work and Work with me in %s", async (locale, title) => {
    const document = await home(four, locale);
    const section = document.querySelector("main > section[aria-labelledby=writing]")!;
    expect(section.previousElementSibling!.getAttribute("aria-labelledby")).toBe("selected-work");
    expect(section.nextElementSibling!.getAttribute("aria-labelledby")).toBe("work-with-me");
    expect(section.querySelector("h2#writing")!.textContent).toBe(title);
    expect(section.textContent).toContain("[B]");
  });

  it("shows only the 3 newest posts, newest first", async () => {
    const all = await rows(four);
    expect(titles(all)).toEqual(["d in en", "c in en", "b in en"]);
    expect(all.map((row) => row.querySelector("time")!.textContent)).toEqual([
      "14.11.26",
      "22.10.26",
      "14.09.26",
    ]);
  });

  it("shows every post when there are fewer than 3", async () => {
    expect(await rows(four.slice(0, 1))).toHaveLength(1);
  });

  it("counts a translated post once, and tags an untranslated one", async () => {
    const posts = [post("d", "2026-11-14", "pt-br"), ...four];
    const all = await rows(posts, "pt-br");
    expect(titles(all)).toEqual(["d in pt-br", "c in en", "b in en"]);
    expect(all.map((row) => row.querySelector(".type-mono-label")!.textContent)).toEqual([
      "14.11.26",
      "EN22.10.26",
      "EN14.09.26",
    ]);
  });

  it("links each row to its post, with an icon, an arrow and the hover effect", async () => {
    const all = await rows(four);
    expect(all.map((row) => row.querySelector("a")!.getAttribute("href"))).toEqual([
      "/blog/d",
      "/blog/c",
      "/blog/b",
    ]);
    for (const row of all) {
      // The hover effect itself is covered in ui.test.tsx.
      expect(row.querySelector("a")!.classList).toContain("group/link");
      expect(row.querySelectorAll("svg")).toHaveLength(2);
    }
  });

  it.each(["en", "pt-br"] as const)("is hidden without posts in %s", async (locale) => {
    const document = await home([], locale);
    expect(document.querySelector("#writing, [aria-labelledby=writing]")).toBeNull();
    const { title, empty } = messages[locale].writing;
    const headings = [...document.querySelectorAll("h2")].map((h2) => h2.textContent);
    expect(headings).not.toContain(title);
    expect(document.body.textContent).not.toContain(empty);
  });
});
