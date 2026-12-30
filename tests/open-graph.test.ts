import { readdirSync } from "node:fs";
import { join } from "node:path";
import { createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateMetadata as notFoundMetadata } from "@/app/[locale]/404/page";
import { generateMetadata as postMetadata } from "@/app/[locale]/blog/[slug]/page";
import { generateMetadata as blogMetadata } from "@/app/[locale]/blog/page";
import { generateMetadata as homeMetadata } from "@/app/[locale]/page";
import { dynamicParams, generateStaticParams, GET } from "@/app/og/[...path]/route";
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

const pages = {
  "[locale]/page.tsx": homeMetadata,
  "[locale]/blog/page.tsx": blogMetadata,
  "[locale]/404/page.tsx": notFoundMetadata,
  "[locale]/blog/[slug]/page.tsx": () =>
    postMetadata({ params: Promise.resolve({ slug: "plain" }) }),
};

const get = (path: string[]) =>
  GET(new Request(`${site}/og/${path.join("/")}`), { params: Promise.resolve({ path }) });

const builtImages = () => generateStaticParams().map(({ path }) => path.join("/"));

beforeEach(() => {
  current.locale = "en";
  current.posts = [post("plain", "en"), post("plain", "pt-br")];
});

describe("page metadata (PRD §7.2)", () => {
  it("is checked below for every page there is", () => {
    const app = join(import.meta.dirname, "../app");
    const files = readdirSync(app, { recursive: true, encoding: "utf8" });
    expect(files.filter((file) => /(^|\/)page\.tsx?$/.test(file)).sort()).toEqual(
      Object.keys(pages).sort(),
    );
  });

  it.each([
    ["[locale]/page.tsx", "en", "Lucas Henriques", messages.en.hero.availability],
    ["[locale]/page.tsx", "pt-br", "Lucas Henriques", messages["pt-br"].hero.availability],
    ["[locale]/blog/page.tsx", "en", "Writing", "Posts by Lucas Henriques."],
    ["[locale]/blog/page.tsx", "pt-br", "Textos", "Textos de Lucas Henriques."],
    ["[locale]/404/page.tsx", "en", "Page not found", messages.en.notFound.text],
    ["[locale]/404/page.tsx", "pt-br", "Página não encontrada", messages["pt-br"].notFound.text],
    ["[locale]/blog/[slug]/page.tsx", "en", "plain in en", "About plain in en"],
    ["[locale]/blog/[slug]/page.tsx", "pt-br", "plain in pt-br", "About plain in pt-br"],
  ] as const)("gives %s a title, description and image in %s", async (file, locale, title, description) => {
    current.locale = locale;
    const metadata = await pages[file]();
    const name = "Lucas Henriques";
    expect(metadata.title).toBe(title === name ? name : `${title} — ${name}`);
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      siteName: name,
      locale: { en: "en_US", "pt-br": "pt_BR" }[locale],
      title,
      description,
      images: [{ url: expect.stringContaining(`${site}/og/${locale}/`), alt: title }],
    });
    expect(metadata.openGraph!.url).toBe(metadata.alternates?.canonical);

    // The image is one of those written at build time.
    const [{ url }] = metadata.openGraph!.images as { url: string }[];
    expect(builtImages()).toContain(url.slice(`${site}/og/`.length));
  });

  it("uses a post's cover instead of a generated image", async () => {
    current.posts = [post("plain", "en", { cover: "/images/blog/a cover.jpg" })];
    const metadata = await pages["[locale]/blog/[slug]/page.tsx"]();
    expect(metadata.openGraph!.images).toEqual([
      { url: `${site}/images/blog/a%20cover.jpg`, alt: "plain in en" },
    ]);
  });
});

describe("generated images", () => {
  it("exist for every page and every post without a cover, and nothing else", async () => {
    current.posts = [post("a", "en"), post("a", "pt-br", { cover: "/a.jpg" })];
    expect(builtImages()).toEqual([
      "en/home.png",
      "en/blog.png",
      "en/404.png",
      "pt-br/home.png",
      "pt-br/blog.png",
      "pt-br/404.png",
      "en/blog/a.png",
    ]);
    expect(dynamicParams).toBe(false);
    expect((await get(["en", "blog", "unknown.png"])).status).toBe(404);
  });

  it.each([
    ["a page", ["pt-br", "home.png"], undefined],
    ["a post with a very long title", ["en", "blog", "plain.png"], "Processo “não” ".repeat(40)],
  ])("are 1200 × 630 PNG files for %s", async (_case, path, title) => {
    if (title) current.posts = [post("plain", "en", { title, description: title })];
    const response = await get(path);
    expect(response.headers.get("content-type")).toBe("image/png");
    const file = Buffer.from(await response.arrayBuffer());
    expect(file.subarray(1, 4).toString()).toBe("PNG");
    expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1200, 630]);
  });
});
