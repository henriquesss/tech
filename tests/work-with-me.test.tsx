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

/** The section as rendered on the home page. */
async function section(locale: Locale) {
  current.locale = locale;
  const html = await new Response((await prerender(<HomePage />)).prelude).text();
  return new JSDOM(html).window.document.querySelector(
    "main > section[aria-labelledby=work-with-me]",
  )!;
}

describe("Work with me (PRD §6.5)", () => {
  // Role and contract are TODO until D3 is decided.
  it.each([
    [
      "en",
      {
        heading: "Work with me",
        title: "Looking for an engineer on your team?",
        text: "I'm based in Brazil and open to full-time roles with international teams.",
        rows: [
          ["Role", "TODO"],
          ["Location", "Brazil, UTC−3"],
          ["Contract", "TODO"],
        ],
        button: "Book a 15-min call",
      },
    ],
    [
      "pt-br",
      {
        heading: "Trabalhe comigo",
        title: "Procurando um engenheiro para o seu time?",
        text: "Moro no Brasil e estou aberto a vagas em tempo integral em equipes internacionais.",
        rows: [
          ["Cargo", "TODO"],
          ["Localização", "Brasil, UTC−3"],
          ["Contrato", "TODO"],
        ],
        button: "Agendar conversa de 15 min",
      },
    ],
  ] as const)("has the title, text, three rows and button in %s", async (locale, copy) => {
    const element = await section(locale);
    expect(element.querySelector("h2#work-with-me")!.textContent).toBe(copy.heading);
    expect(element.textContent).toContain("[S]");

    const card = element.querySelector(".bg-inverse-bg")!;
    expect([...card.children].map((child) => child.tagName)).toEqual(["H3", "P", "DL", "A"]);
    const [title, text, list, button] = card.children;
    expect(title.textContent).toBe(copy.title);
    expect(text.textContent).toBe(copy.text);
    expect(
      [...list.children].map((row) => [...row.children].map((cell) => cell.textContent)),
    ).toEqual(copy.rows);
    expect(button.textContent).toBe(copy.button);
  });

  it.each(["en", "pt-br"] as const)("opens Calendly in a new tab in %s", async (locale) => {
    const links = (await section(locale)).querySelectorAll("a");
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("https://calendly.com/henriques-pessoal/30min");
    expect(links[0].getAttribute("target")).toBe("_blank");
    expect(links[0].getAttribute("rel")).toBe("noopener");
    // The ↗ is an icon, hidden from screen readers.
    expect(links[0].querySelector("svg[aria-hidden=true]")).not.toBeNull();
  });
});
