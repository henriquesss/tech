import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { prerender } from "react-dom/static";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/[locale]/page";
import { CurrentYear } from "@/components/current-year";
import { Footer } from "@/components/footer";
import type { Locale } from "@/i18n/routing";
import { messages } from "@/lib/messages";

const current = vi.hoisted(() => ({ locale: "en" as Locale }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

async function open(locale: Locale, page: Parameters<typeof prerender>[0]) {
  current.locale = locale;
  const html = await new Response((await prerender(page)).prelude).text();
  return new JSDOM(html).window.document;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("footer (PRD §6.11)", () => {
  it("is on the home page, after the main content", async () => {
    const page = await open("en", await HomePage());
    expect(page.querySelector("footer")!.previousElementSibling!.tagName).toBe("MAIN");
  });

  it.each([
    ["en", "Privacy", "/privacy"],
    ["pt-br", "Privacidade", "/pt-br/privacy"],
  ] as const)("has the links in the layout's order, then privacy, in %s", async (locale, ...privacy) => {
    const links = (await open(locale, <Footer />)).querySelectorAll("footer a");
    expect([...links].map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["henriques.pessoal@gmail.com", "mailto:henriques.pessoal@gmail.com"],
      ["GitHub", "https://github.com/henriquesss"],
      ["LinkedIn", "https://www.linkedin.com/in/lucas-henriques/"],
      privacy,
    ]);
  });

  it("wraps on narrow screens, with 14 px links as in LAYOUT.png", async () => {
    const footer = (await open("en", <Footer />)).querySelector("footer")!;
    expect(footer.classList).toContain("flex-wrap");
    expect(footer.classList).toContain("text-sm");
  });

  it.each([2026, 2031])("has the copyright with the year of the build: %i", async (year) => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(year, 5, 1) });
    const copyright = (await open("en", <Footer />)).querySelector("footer p")!;
    expect(copyright.textContent).toBe(`© ${year} Lucas Henriques`);
    expect(copyright.classList).toContain("type-mono-label");
  });

  it("corrects the year in the browser when the build is from an earlier one", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 1, 12) });
    const element = <CurrentYear builtIn={2026} />;
    const html = renderToString(element);
    expect(html).toBe("2026");

    const { window } = new JSDOM(`<p>${html}</p>`);
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const container = window.document.querySelector("p")!;
    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(container, element, { onRecoverableError }));
    expect(container.textContent).toBe("2027");
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => root.unmount());
  });
});
