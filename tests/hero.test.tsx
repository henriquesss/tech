import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/[locale]/page";
import type { Locale } from "@/i18n/routing";
import { messages } from "@/lib/messages";

const current = vi.hoisted(() => ({ locale: "en" as Locale }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

/** The hero as rendered on the home page. */
async function hero(locale: Locale) {
  current.locale = locale;
  const html = await new Response((await prerender(<HomePage />)).prelude).text();
  return new JSDOM(html).window.document.querySelector("main > section:first-child")!;
}

const classes = [
  "type-hero-title", // 36/40 px, then 48/52 px from 640 px: see design-tokens.test.tsx
  "type-hero-lead",
  "type-body",
  "type-mono-label",
];

describe("hero (PRD §6.2)", () => {
  it.each([
    [
      "en",
      [
        /^Hey there, I’m Lucas Henriques$/,
        /^By day I lead engineering at henrilab\., an international software consultancy .+\.$/,
        /^What started over 10 years ago as a solo engineering practice.+\.$/,
        /^Based in Brazil \(UTC−3\) · Open to full-time international roles$/,
      ],
    ],
    [
      "pt-br",
      [
        /^Olá, eu sou Lucas Henriques$/,
        /^No dia a dia, lidero a engenharia da henrilab\., uma consultoria internacional .+\.$/,
        /^O que começou há mais de 10 anos .+\.$/,
        /^Moro no Brasil \(UTC−3\) · Aberto a vagas internacionais em tempo integral$/,
      ],
    ],
  ] as const)("has the title, two paragraphs and the mono line in %s", async (locale, texts) => {
    const parts = [...(await hero(locale)).children];
    expect(parts.map((part) => part.tagName)).toEqual(["H1", "P", "P", "P"]);
    parts.forEach((part, index) => {
      expect(part.textContent).toMatch(texts[index]);
      expect(part.classList).toContain(classes[index]);
    });
  });

  it("breaks the title before the name, as in the layout", async () => {
    const title = (await hero("en")).querySelector("h1")!;
    expect(title.querySelector("br")!.nextSibling!.textContent).toBe("Lucas Henriques");
  });

  it.each(["en", "pt-br"] as const)("shows no unfinished text in %s", async (locale) => {
    expect((await hero(locale)).textContent).not.toMatch(/TODO|[<>]/);
  });
});
