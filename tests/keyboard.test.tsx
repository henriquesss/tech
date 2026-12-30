import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { compile } from "tailwindcss";
import { describe, expect, it, vi } from "vitest";
import NotFound from "@/app/[locale]/not-found";
import LocaleLayout from "@/app/[locale]/layout";
import HomePage from "@/app/[locale]/page";
import { InverseCard } from "@/components/card";
import type { Locale } from "@/i18n/routing";
import { messages } from "@/lib/messages";

const current = vi.hoisted(() => ({ locale: "en" as Locale }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

const root = join(import.meta.dirname, "..");
const globals = readFileSync(join(root, "app/globals.css"), "utf8");

async function html(node: ReactNode) {
  return new JSDOM(await new Response((await prerender(node)).prelude).text()).window.document;
}

async function open(locale: Locale, children: ReactNode) {
  current.locale = locale;
  return html(await LocaleLayout({ children, params: Promise.resolve({ locale }) }));
}

/** The CSS generated for these classes, on one line. */
async function css(classes: Iterable<string> = []) {
  const compiler = await compile(globals, {
    loadStylesheet: async (_id, base) => {
      const path = join(root, "node_modules/tailwindcss/index.css");
      return { path, base, content: readFileSync(path, "utf8") };
    },
  });
  return compiler.build([...classes]).replace(/\s+/g, " ");
}

describe("skip link (PRD §9)", () => {
  it.each([
    ["en", "home", "Skip to content", HomePage],
    ["pt-br", "home", "Ir para o conteúdo", HomePage],
    ["en", "404", "Skip to content", NotFound],
    ["pt-br", "404", "Ir para o conteúdo", NotFound],
  ] as const)("comes first and leads to the content: %s %s", async (locale, _page, text, Page) => {
    const document = await open(locale, await Page());
    const link = document.querySelector("a, button, input, [tabindex]")!;
    expect(link.textContent).toBe(text);

    const target = document.querySelector(link.getAttribute("href")!)!;
    expect(target.tagName).toBe("MAIN");
    // Lets every browser and screen reader move focus there.
    expect(target.getAttribute("tabindex")).toBe("-1");
    expect(document.querySelectorAll("main")).toHaveLength(1);
  });

  it("is hidden until it has focus, without moving the page", async () => {
    const link = (await open("en", null)).querySelector("a")!;
    const styles = await css(link.classList);
    expect(link.classList).toContain("fixed");
    expect(styles).toMatch(/\.not-focus\\:sr-only:not\(:focus\) \{[^}]*clip-path: inset\(50%\);/);
  });

  it("has a target on every page: they all use <Main>, not <main>", () => {
    const files = readdirSync(join(root, "app"), { recursive: true, encoding: "utf8" });
    for (const file of files.filter((name) => name.endsWith(".tsx"))) {
      expect(readFileSync(join(root, "app", file), "utf8"), file).not.toMatch(/<main\b/);
    }
  });
});

describe("keyboard focus (PRD §9)", () => {
  it("has a ring on every element, in the text color of the current theme", async () => {
    expect(await css()).toContain(
      ":focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }",
    );
    expect(globals).toContain("--focus: var(--text);");
  });

  it("has a ring that stands out on an inverse card", async () => {
    const card = (await html(<InverseCard>Text</InverseCard>)).querySelector("div")!;
    expect(await css(card.classList)).toContain("--focus: var(--inverse-text);");
  });

  it("is never removed, except on <main>, which only the skip link focuses", () => {
    const components = readdirSync(join(root, "components")).filter((name) => name.endsWith(".tsx"));
    const without = components.filter((name) =>
      /outline-(none|hidden|0)\b/.test(readFileSync(join(root, "components", name), "utf8")),
    );
    expect(without).toEqual(["main.tsx"]);
  });
});
