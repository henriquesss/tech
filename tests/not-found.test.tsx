import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import NotFoundPage, { generateMetadata } from "@/app/[locale]/404/page";
import type { Locale } from "@/i18n/routing";
import { messages } from "@/lib/messages";
import nextConfig from "@/next.config";

const current = vi.hoisted(() => ({ locale: "en" as Locale }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

/** The page's HTML before any JavaScript runs, and the errors thrown inside it. */
async function open(locale: Locale) {
  current.locale = locale;
  const errors: unknown[] = [];
  const { prelude } = await prerender(<NotFoundPage />, {
    onError: (error) => void errors.push(error),
  });
  const { document } = new JSDOM(await new Response(prelude).text()).window;
  return { document, errors };
}

describe("404 page (PRD §4)", () => {
  it.each([
    ["en", "Page not found", "Go to the home page", "/"],
    ["pt-br", "Página não encontrada", "Ir para a página inicial", "/pt-br"],
  ] as const)("is readable without JavaScript in %s", async (locale, title, home, href) => {
    const { document } = await open(locale);
    expect(document.querySelector("h1")!.textContent).toBe(title);
    const link = document.querySelector("main a")!;
    expect(link.textContent).toBe(home);
    expect(link.getAttribute("href")).toBe(href);
    expect((await generateMetadata()).title).toBe(`${title} — Lucas Henriques`);
  });

  it("tells Next.js to answer with a 404 status", async () => {
    const { errors } = await open("en");
    expect(errors).toEqual([
      expect.objectContaining({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" }),
    ]);
  });

  it("has the header and footer around the message", async () => {
    const { document } = await open("pt-br");
    const main = document.querySelector("main")!;
    expect(main.previousElementSibling!.tagName).toBe("HEADER");
    expect(main.nextElementSibling!.tagName).toBe("FOOTER");
    // Contact is on the home page.
    expect(document.querySelector('header a[href$="#contact"]')!.getAttribute("href")).toBe(
      "/pt-br#contact",
    );
  });

  it("is used for every URL that nothing else matches, Portuguese first", async () => {
    // Only `fallback` runs after all files, pages and endpoints were checked.
    expect(await nextConfig.rewrites!()).toEqual({
      beforeFiles: [],
      afterFiles: [],
      fallback: [
        { source: "/pt-br/:path*", destination: "/pt-br/404" },
        { source: "/:path*", destination: "/en/404" },
      ],
    });
  });
});
