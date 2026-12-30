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

async function home(locale: Locale) {
  current.locale = locale;
  const html = await new Response((await prerender(<HomePage />)).prelude).text();
  return new JSDOM(html).window.document;
}

describe("Contact (PRD §6.7)", () => {
  it.each([
    ["en", "Contact"],
    ["pt-br", "Contato"],
  ] as const)("is the last section, with its title and label, in %s", async (locale, title) => {
    const page = await home(locale);
    const section = page.querySelector("main")!.lastElementChild!;
    expect(section.tagName).toBe("SECTION");
    expect(section.id).toBe("contact");

    const heading = section.querySelector("h2")!;
    expect(heading.textContent).toBe(title);
    expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
    expect(heading.nextElementSibling!.textContent).toBe("[C]");
  });

  it("is where the header's button leads", async () => {
    const page = await home("en");
    const href = page.querySelector('header a[href$="#contact"]')!.getAttribute("href")!;
    expect(page.querySelectorAll(href)).toHaveLength(1);
  });

  it.each([
    ["en", "Book a 15-min call"],
    ["pt-br", "Agendar conversa de 15 min"],
  ] as const)("has the call first and the social links last in %s", async (locale, book) => {
    const section = (await home(locale)).querySelector("#contact")!;
    const links = [...section.querySelectorAll("a")];
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href"), link.target, link.rel]),
    ).toEqual([
      [book, "https://calendly.com/henriques-pessoal/30min", "_blank", "noopener"],
      ["LinkedIn", "https://www.linkedin.com/in/lucas-henriques/", "_blank", "noopener"],
      ["GitHub", "https://github.com/henriquesss", "_blank", "noopener"],
      ["henriques.pessoal@gmail.com", "mailto:henriques.pessoal@gmail.com", "", ""],
    ]);
    expect(section.lastElementChild!.tagName).toBe("UL");
    expect(section.lastElementChild!.querySelectorAll("a")).toHaveLength(3);
  });
});
