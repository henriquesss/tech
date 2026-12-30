import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { prerender } from "react-dom/static";
import { compile } from "tailwindcss";
import { describe, expect, it, vi } from "vitest";
import PostPage, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from "@/app/[locale]/blog/[slug]/page";
import { mainId } from "@/components/main";
import type { Locale } from "@/i18n/routing";
import { renderMarkdown } from "@/lib/markdown";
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

const post = (slug: string, locale: Locale, more: Partial<Post> = {}): Post => ({
  slug,
  locale,
  date: "2026-11-04",
  title: `${slug} in ${locale}`,
  description: `About ${slug} in ${locale}`,
  draft: false,
  body: "Hello",
  ...more,
});

const props = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function open(item: Post) {
  current.posts = [item];
  current.locale = item.locale;
  const { prelude } = await prerender(await PostPage(props(item.slug)));
  return new JSDOM(await new Response(prelude).text()).window.document;
}

describe("post addresses (PRD §4)", () => {
  it("exist at build time for each post, only in the languages it's written in", () => {
    current.posts = [post("both", "en"), post("both", "pt-br"), post("a", "en")];
    expect(generateStaticParams()).toEqual([
      { locale: "en", slug: "both" },
      { locale: "pt-br", slug: "both" },
      { locale: "en", slug: "a" },
    ]);
    expect(dynamicParams).toBe(false);
  });

  it("are all listed whatever the language, or Next.js skips them when one has no posts", () => {
    // Next.js passes the language. Using it could return an empty list.
    expect(generateStaticParams).toHaveLength(0);
  });

  it("answer with a 404 when the post isn't in that language", async () => {
    current.posts = [post("only", "pt-br")];
    current.locale = "en";
    const missing = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };
    await expect(PostPage(props("only"))).rejects.toMatchObject(missing);
    await expect(generateMetadata(props("only"))).rejects.toMatchObject(missing);
  });

  it("have the title, description and links to every version", async () => {
    current.posts = [post("both", "en"), post("both", "pt-br")];
    current.locale = "pt-br";
    expect(await generateMetadata(props("both"))).toMatchObject({
      title: "both in pt-br — Lucas Henriques",
      description: "About both in pt-br",
      alternates: {
        canonical: "https://henriques.tech/pt-br/blog/both",
        languages: {
          en: "https://henriques.tech/blog/both",
          "pt-br": "https://henriques.tech/pt-br/blog/both",
          "x-default": "https://henriques.tech/blog/both",
        },
      },
    });
  });

  it("don't mention a translation that doesn't exist", async () => {
    current.posts = [post("only", "pt-br")];
    current.locale = "pt-br";
    expect((await generateMetadata(props("only"))).alternates?.languages).toEqual({
      "pt-br": "https://henriques.tech/pt-br/blog/only",
    });
  });
});

describe("post page (PRD §6.4)", () => {
  it.each([
    ["en", "Updated 12.12.26"],
    ["pt-br", "Atualizado em 12.12.26"],
  ] as const)("shows title, dates, tags and cover in %s", async (locale, updated) => {
    const document = await open(
      post("a", locale, {
        updated: "2026-12-12",
        tags: ["ai", "process"],
        cover: "/images/blog/a.jpg",
      }),
    );
    const article = document.querySelector("main article")!;
    expect([...document.querySelectorAll("h1")].map((h1) => h1.textContent)).toEqual([
      `a in ${locale}`,
    ]);

    const times = [...article.querySelectorAll("time")];
    expect(times.map((time) => [time.textContent, time.getAttribute("datetime")])).toEqual([
      ["04.11.26", "2026-11-04"],
      ["12.12.26", "2026-12-12"],
    ]);
    expect(times[1].parentElement!.textContent).toBe(updated);

    expect([...article.querySelectorAll("ul li")].map((tag) => tag.textContent)).toEqual([
      "ai",
      "process",
    ]);

    const cover = article.querySelector("img")!;
    expect(decodeURIComponent(cover.getAttribute("src")!)).toContain("/images/blog/a.jpg");
    expect(cover.getAttribute("alt")).toBe("");
  });

  it("leaves out what the post doesn't have", async () => {
    const article = (await open(post("a", "en"))).querySelector("article")!;
    expect(article.querySelectorAll("time")).toHaveLength(1);
    expect(article.querySelector("ul, img")).toBeNull();
    expect(article.textContent).not.toContain("Updated");
  });

  it("renders the body with the Markdown pipeline, in the post's language", async () => {
    const body = '## Método\n\nText[^1]\n\n```ts\nconst a = "b";\n```\n\n[^1]: Nota';
    const content = (await open(post("a", "pt-br", { body }))).querySelector(".post-body")!;
    const expected = new JSDOM(await renderMarkdown(body, "pt-br")).window.document.body;
    expect(content.innerHTML).toBe(expected.innerHTML);
    expect(content.querySelector('.heading a[href="#método"]')).not.toBeNull();
    expect(content.querySelector("pre.shiki")).not.toBeNull();
    expect(content.querySelector("#footnote-label")!.textContent).toBe("Notas de rodapé");
  });

  it("keeps the skip link's target apart from every heading", async () => {
    const headings = ["Content", "mainContent", "Main content"];
    const body = headings.map((text) => `## ${text}`).join("\n\n");
    const document = await open(post("a", "en", { body }));
    // Compared as text: without a doctype, "#id" selectors ignore case here, unlike on the site.
    const owners = [...document.querySelectorAll("[id]")].filter(({ id }) => id === mainId);
    expect(owners.map(({ tagName }) => tagName)).toEqual(["MAIN"]);
  });
});

describe("post styles", () => {
  it("scroll code and tables inside the page, and animate colors only", async () => {
    const root = join(import.meta.dirname, "..");
    const compiler = await compile(readFileSync(join(root, "app/globals.css"), "utf8"), {
      loadStylesheet: async (_id, base) => {
        const path = join(root, "node_modules/tailwindcss/index.css");
        return { path, base, content: readFileSync(path, "utf8") };
      },
    });
    const css = compiler.build([]).replace(/\s+/g, " ");
    const styles = css.slice(css.indexOf(".post-body {"));
    expect(styles).toMatch(/ pre \{[^}]*overflow-x: auto;/);
    expect(styles).toMatch(/ table \{[^}]*overflow-x: auto;/);
    expect(styles).toMatch(/ \.sr-only \{[^}]*clip-path: inset\(50%\);/);
    const [, animated] = styles.match(/transition-property: ([^;]+);/)!;
    expect(animated).not.toMatch(/all|transform|width|height|margin/);
  });
});
