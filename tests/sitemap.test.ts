import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap, { sitemapEntries } from "@/app/sitemap";
import { parsePost, type Post } from "@/lib/posts";

const site = "https://henriques.tech";
const source = (draft = false) =>
  `---\ntitle: "A post"\ndescription: "About it"\ndate: 2026-10-22\ndraft: ${draft}\n---\n\nText\n`;
const post = (locale: Post["locale"], slug: string): Post => ({
  ...parsePost(`${slug}.md`, source()),
  slug,
  locale,
});

const find = (url: string, posts: Post[] = []) =>
  sitemapEntries(posts).find((entry) => entry.url === url);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("app/sitemap.ts", () => {
  it("lists every page once, with posts only in the languages they are written in", () => {
    const posts = [post("en", "both"), post("pt-br", "both"), post("pt-br", "only")];
    expect(sitemapEntries(posts).map(({ url }) => url)).toEqual([
      `${site}/`,
      `${site}/pt-br`,
      `${site}/blog`,
      `${site}/pt-br/blog`,
      `${site}/blog/both`,
      `${site}/pt-br/blog/both`,
      `${site}/pt-br/blog/only`,
    ]);
  });

  // Fails when a page is added to the site but not to the sitemap.
  it("covers every page file in app/[locale]", () => {
    const folder = join(import.meta.dirname, "../app/[locale]");
    const pages = readdirSync(folder, { recursive: true, encoding: "utf8" })
      .filter((file) => /(^|\/)page\.tsx$/.test(file))
      .map((file) => `/${file.replace(/\/?page\.tsx$/, "")}`)
      .filter((page) => page !== "/404");
    const listed = sitemapEntries([post("en", "[slug]")])
      .map(({ url }) => url.slice(site.length))
      .filter((path) => !path.startsWith("/pt-br"));
    expect(listed.sort()).toEqual(pages.sort());
  });

  it.each(["", "/pt-br"])("links both languages of a page and its translations (%s)", (prefix) => {
    const posts = [post("en", "both"), post("pt-br", "both")];
    expect(find(`${site}${prefix}/blog`)?.alternates?.languages).toEqual({
      en: `${site}/blog`,
      "pt-br": `${site}/pt-br/blog`,
      "x-default": `${site}/blog`,
    });
    expect(find(`${site}${prefix}/blog/both`, posts)?.alternates?.languages).toEqual({
      en: `${site}/blog/both`,
      "pt-br": `${site}/pt-br/blog/both`,
      "x-default": `${site}/blog/both`,
    });
  });

  it("doesn't link a translation that doesn't exist", () => {
    const posts = [post("en", "english"), post("pt-br", "only")];
    expect(find(`${site}/blog/english`, posts)?.alternates?.languages).toEqual({
      en: `${site}/blog/english`,
      "x-default": `${site}/blog/english`,
    });
    expect(find(`${site}/pt-br/blog/only`, posts)?.alternates?.languages).toEqual({
      "pt-br": `${site}/pt-br/blog/only`,
    });
  });

  it.each(["production", "development"])("leaves drafts out, with NODE_ENV=%s", (env) => {
    const root = mkdtempSync(join(tmpdir(), "sitemap-"));
    try {
      for (const locale of ["en", "pt-br"]) {
        mkdirSync(join(root, "content/blog", locale), { recursive: true });
      }
      writeFileSync(join(root, "content/blog/en/a-post.md"), source());
      // A draft translation of a published post must not be linked either.
      writeFileSync(join(root, "content/blog/pt-br/a-post.md"), source(true));
      writeFileSync(join(root, "content/blog/en/a-draft.md"), source(true));
      vi.stubEnv("NODE_ENV", env);
      vi.spyOn(process, "cwd").mockReturnValue(root);

      const entries = sitemap();
      expect(entries.map(({ url }) => url)).toContain(`${site}/blog/a-post`);
      expect(JSON.stringify(entries)).not.toMatch(/a-draft|pt-br\/blog\/a-post/);
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});

describe("app/robots.ts", () => {
  it("lets every crawler in, except to the API, and points to the sitemap", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: "/api/" },
      sitemap: `${site}/sitemap.xml`,
    });
  });
});
