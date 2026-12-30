import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { prerender } from "react-dom/static";
import { compile } from "tailwindcss";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/[locale]/page";
import { Header } from "@/components/header";
import type { Locale } from "@/i18n/routing";
import { messages } from "@/lib/messages";

const current = vi.hoisted(() => ({ locale: "en" as Locale }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

const root = join(import.meta.dirname, "..");

async function open(locale: Locale, page: Parameters<typeof prerender>[0]) {
  current.locale = locale;
  const html = await new Response((await prerender(page)).prelude).text();
  return new JSDOM(html).window.document;
}

const header = (locale: Locale, pathname: `/${string}` = "/") =>
  open(locale, <Header pathname={pathname} />);

/** The CSS generated for one element's classes, on one line. */
async function css(element: Element) {
  const compiler = await compile(readFileSync(join(root, "app/globals.css"), "utf8"), {
    loadStylesheet: async (_id, base) => {
      const path = join(root, "node_modules/tailwindcss/index.css");
      return { path, base, content: readFileSync(path, "utf8") };
    },
  });
  return compiler.build([...element.classList]).replace(/\s+/g, " ");
}

describe("header (PRD §6.1)", () => {
  it("is on the home page, before the main content", async () => {
    const page = await open("en", await HomePage());
    expect(page.querySelector("header")!.nextElementSibling!.tagName).toBe("MAIN");
  });

  it("has an 80 px square avatar with a 16 px radius", async () => {
    const avatar = (await header("en")).querySelector("[data-avatar]")!;
    const styles = await css(avatar);
    expect(styles).toMatch(/\.size-20 \{ width: calc\(var\(--spacing\) \* 20\); height: calc\(var\(--spacing\) \* 20\);/);
    expect(styles).toContain("--spacing: 0.25rem;");
    expect(styles).toContain("border-radius: 16px;");
    expect(styles).toContain("flex-shrink: 0;");
  });

  it.each([
    ["en", "Switch theme"],
    ["pt-br", "Alternar tema"],
  ] as const)("has the theme toggle in %s", async (locale, name) => {
    const button = (await header(locale)).querySelector("button")!;
    expect(button.getAttribute("aria-label")).toBe(name);
  });

  it.each([
    ["en", "/", "Say hello", "#contact"],
    ["pt-br", "/", "Diga olá", "#contact"],
    ["en", "/blog", "Say hello", "/#contact"],
    ["pt-br", "/blog", "Diga olá", "/pt-br#contact"],
  ] as const)("links to Contact in %s from %s", async (locale, pathname, text, href) => {
    const button = (await header(locale, pathname)).querySelector('a[href$="#contact"]')!;
    expect(button.textContent).toBe(text);
    expect(button.getAttribute("href")).toBe(href);
  });
});

describe("language switch (PRD §6.10)", () => {
  it.each([
    ["en", "/", "/pt-br"],
    ["pt-br", "/", "/"],
    ["en", "/blog", "/pt-br/blog"],
    ["pt-br", "/blog", "/blog"],
    ["en", "/blog/a-post", "/pt-br/blog/a-post"],
    ["pt-br", "/privacy", "/privacy"],
  ] as const)("goes from %s %s to %s", async (locale, pathname, href) => {
    const links = (await header(locale, pathname)).querySelectorAll("nav a");
    expect([...links].map((link) => link.getAttribute("href"))).toEqual([href]);
  });

  it.each([
    ["en", "Language", "EN", "PT, Português", "pt-br"],
    ["pt-br", "Idioma", "PT", "EN, English", "en"],
  ] as const)("reads EN / PT and marks %s as current", async (locale, label, now, name, other) => {
    const nav = (await header(locale)).querySelector("nav")!;
    expect(nav.textContent).toBe("EN/PT");
    expect(nav.getAttribute("aria-label")).toBe(label);
    expect(nav.querySelector("[aria-current]")!.textContent).toBe(now);
    const link = nav.querySelector("a")!;
    expect(link.getAttribute("aria-label")).toBe(name);
    expect(link.getAttribute("hreflang")).toBe(other);
    expect(link.getAttribute("lang")).toBe(other);
  });

  it("is styled like the mono labels", async () => {
    const nav = (await header("en")).querySelector("nav")!;
    const styles = await css(nav);
    expect(nav.classList).toContain("type-mono-label");
    expect(styles).toContain("color: var(--muted);");
  });
});
