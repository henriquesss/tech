import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createTranslator } from "next-intl";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LocaleLayout, { generateMetadata as layoutMetadata } from "@/app/[locale]/layout";
import HomePage, { generateMetadata as homeMetadata } from "@/app/[locale]/page";
import requestConfig from "@/i18n/request";
import type { Locale } from "@/i18n/routing";
import { pageAlternates } from "@/lib/alternates";
import { checkMessages, messages } from "@/lib/messages";
import proxy, { config } from "@/proxy";

const current = vi.hoisted(() => ({ locale: "en" }));

// Both only work inside Next.js. The fake runs the site's real request config.
vi.mock("next/root-params", () => ({ locale: async () => current.locale }));
vi.mock("next-intl/server", () => ({
  getRequestConfig: (create: unknown) => create,
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ ...(await loadConfig()), namespace }),
}));

type Config = { locale: Locale; messages: typeof messages.en; onError: (error: Error) => void };
const loadConfig = (params = {}) =>
  (requestConfig as unknown as (params: object) => Promise<Config>)(params);

/** Unlike renderToStaticMarkup, this waits for async components such as the header. */
const render = async (node: ReactNode) => new Response((await prerender(node)).prelude).text();

beforeEach(() => {
  current.locale = "en";
});

describe("routing (PRD §6.10)", () => {
  const visit = (path: string, headers = {}) =>
    proxy(new NextRequest(`https://henriques.tech${path}`, { headers }));
  const rewrite = (response: Response) => response.headers.get("x-middleware-rewrite");

  it.each([
    ["/", "/en"],
    ["/blog", "/en/blog"],
  ])("serves %s in English without a prefix", (path, internal) => {
    const response = visit(path);
    expect(response.status).toBe(200);
    expect(rewrite(response)).toBe(`https://henriques.tech${internal}`);
  });

  it.each(["/pt-br", "/pt-br/blog"])("serves %s as is", (path) => {
    const response = visit(path);
    expect(response.status).toBe(200);
    expect(rewrite(response)).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("has one address per English page", () => {
    expect(visit("/en/blog").headers.get("location")).toBe("https://henriques.tech/blog");
  });

  it.each([
    ["/", { "accept-language": "pt-BR,pt;q=0.9" }, "https://henriques.tech/en"],
    ["/", { cookie: "NEXT_LOCALE=pt-br" }, "https://henriques.tech/en"],
    ["/", { "x-vercel-ip-country": "BR" }, "https://henriques.tech/en"],
    ["/pt-br", { "accept-language": "en-US" }, null],
    ["/pt-br", { cookie: "NEXT_LOCALE=en" }, null],
  ])("ignores the browser's language and location: %s %o", (path, headers, internal) => {
    const response = visit(path, headers);
    expect(response.headers.get("location")).toBeNull();
    expect(rewrite(response)).toBe(internal);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it.each([
    ["/", true],
    ["/pt-br", true],
    ["/blog/some-post", true],
    ["/api/hire", false],
    ["/_next/static/chunks/main.js", false],
    ["/_vercel/insights/view", false],
    ["/AGENTS.md", false],
    ["/sitemap.xml", false],
  ])("runs on %s: %s", (url, expected) => {
    expect(unstable_doesMiddlewareMatch({ config, nextConfig: {}, url })).toBe(expected);
  });
});

describe("messages", () => {
  it.each([
    ["missing in Portuguese", { a: { b: "x", c: "y" } }, { a: { b: "x" } }, /pt-br\.json: "a\.c"/],
    ["missing in English", { a: "x" }, { a: "x", b: "y" }, /en\.json: "b"/],
    ["empty", { a: "x" }, { a: " " }, /pt-br\.json: "a"/],
  ])("rejects a key that is %s, naming the file and key", (_case, en, ptBr, error) => {
    expect(() => checkMessages({ en, "pt-br": ptBr })).toThrow(error);
  });

  it("accepts files with the same keys", () => {
    expect(() => checkMessages({ en: { a: "x" }, "pt-br": { a: "y" } })).not.toThrow();
  });

  it("throws when a page uses a key that doesn't exist", async () => {
    const t = createTranslator({ ...(await loadConfig()), namespace: "site" });
    expect(() => t("nope" as "name")).toThrow(/MISSING_MESSAGE/);
  });

  it.each(["en", "pt-br"] as const)("loads the %s file for its pages", async (locale) => {
    current.locale = locale;
    expect(await loadConfig()).toMatchObject({ locale, messages: messages[locale] });
  });

  it("uses an explicitly requested language", async () => {
    expect((await loadConfig({ locale: "pt-br" })).locale).toBe("pt-br");
  });
});

describe("page language and links", () => {
  it.each(["en", "pt-br"])("sets lang, title and text in %s", async (locale) => {
    current.locale = locale;
    const page = await LocaleLayout({
      children: await HomePage(),
      params: Promise.resolve({ locale }),
    });
    const html = await render(page);
    expect(html).toContain(`<html lang="${locale}"`);
    expect(html).toContain("Lucas Henriques</h1>");
    expect(await layoutMetadata()).toEqual({ title: "Lucas Henriques" });
  });

  it.each([
    ["en", "Switch theme"],
    ["pt-br", "Alternar tema"],
  ])("names the theme toggle in %s", async (locale, name) => {
    current.locale = locale;
    expect(await render(await HomePage())).toContain(`aria-label="${name}"`);
  });

  it.each([
    ["en", "https://henriques.tech/"],
    ["pt-br", "https://henriques.tech/pt-br"],
  ])("sets the home page links in %s", async (locale, canonical) => {
    current.locale = locale;
    expect((await homeMetadata()).alternates).toEqual({
      canonical,
      languages: {
        en: "https://henriques.tech/",
        "pt-br": "https://henriques.tech/pt-br",
        "x-default": "https://henriques.tech/",
      },
    });
  });

  it("builds links for inner pages", () => {
    expect(pageAlternates("pt-br", "/blog")).toEqual({
      canonical: "https://henriques.tech/pt-br/blog",
      languages: {
        en: "https://henriques.tech/blog",
        "pt-br": "https://henriques.tech/pt-br/blog",
        "x-default": "https://henriques.tech/blog",
      },
    });
  });

  it("links only to languages the page exists in", () => {
    expect(pageAlternates("pt-br", "/blog/a", ["pt-br"]).languages).toEqual({
      "pt-br": "https://henriques.tech/pt-br/blog/a",
    });
  });

  const app = join(import.meta.dirname, "../app");
  // The 404 page isn't at an address of its own, so it has no links to set.
  const pages = readdirSync(app, { recursive: true, encoding: "utf8" }).filter(
    (file) => /(^|\/)page\.tsx?$/.test(file) && file !== "[locale]/404/page.tsx",
  );
  it.each(pages)("%s sets its own canonical URL and hreflang links", (file) => {
    const source = readFileSync(join(app, file), "utf8");
    expect(source).toContain("export async function generateMetadata");
    expect(source).toContain("pageAlternates(");
  });
});
