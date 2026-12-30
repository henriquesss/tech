import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { act } from "react";
import { prerender } from "react-dom/static";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/[locale]/page";
import { CopyBrief } from "@/components/copy-brief";
import type { Locale } from "@/i18n/routing";
import { agentBrief } from "@/lib/leads";
import { messages } from "@/lib/messages";

const current = vi.hoisted(() => ({ locale: "en" as Locale }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

describe("Hire me with your agent (PRD §6.8)", () => {
  it.each([
    ["en", "Hire me with your agent", "Copy"],
    ["pt-br", "Contrate-me com o seu agente", "Copiar"],
  ] as const)("shows the shared brief before the social links in %s", async (locale, title, copy) => {
    current.locale = locale;
    const html = await new Response((await prerender(<HomePage />)).prelude).text();
    const section = new JSDOM(html).window.document.querySelector("#contact")!;

    expect(section.querySelector("h3")!.textContent).toBe(title);
    // In the HTML, so it can be read and selected without JavaScript.
    const brief = section.querySelector("pre")!;
    expect(brief.textContent).toBe(agentBrief);
    expect(brief.querySelector("code")!.lang).toBe("en");
    expect(section.querySelector("button")!.textContent).toBe(copy);
    expect(section.querySelector('[role="status"]')!.textContent).toBe("");
    expect(section.lastElementChild!.previousElementSibling!.contains(brief)).toBe(true);
  });
});

const cleanup: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const task of cleanup.splice(0)) await task();
  vi.unstubAllGlobals();
});

/** Starts the component in a browser with the given clipboard. */
async function open(clipboard: { writeText: (text: string) => Promise<void> } | undefined) {
  const { window } = new JSDOM('<!DOCTYPE html><div id="root"></div>');
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", window.document);
  Object.defineProperty(window.navigator, "clipboard", { value: clipboard });
  vi.stubGlobal("navigator", window.navigator);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const { createRoot } = await import("react-dom/client");
  const root = createRoot(window.document.querySelector("#root")!);
  const labels = { brief: "Brief", copy: "Copy", copied: "Copied", failed: "Blocked" };
  await act(async () => root.render(<CopyBrief brief={agentBrief} labels={labels} />));
  cleanup.push(() => act(async () => root.unmount()));

  return {
    copy: () => act(async () => window.document.querySelector("button")!.click()),
    status: () => window.document.querySelector('[role="status"]')!.textContent,
    selection: () => window.getSelection()!.toString(),
  };
}

describe("Copy button", () => {
  it("copies the whole brief and confirms it", async () => {
    const writeText = vi.fn(async () => {});
    const page = await open({ writeText });
    expect(page.status()).toBe("");

    await page.copy();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(agentBrief);
    expect(page.status()).toBe("Copied");
    expect(page.selection()).toBe("");
  });

  it.each([
    ["refuses", { writeText: () => Promise.reject(new Error("NotAllowedError")) }],
    ["is missing", undefined],
  ])("selects the text and says so when the clipboard %s", async (_case, clipboard) => {
    const page = await open(clipboard);
    await page.copy();
    expect(page.status()).toBe("Blocked");
    expect(page.selection()).toBe(agentBrief);
  });

  it("replaces an earlier failure when a second copy works", async () => {
    const writeText = vi
      .fn<(text: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error("NotAllowedError"))
      .mockResolvedValueOnce();
    const page = await open({ writeText });
    await page.copy();
    expect(page.status()).toBe("Blocked");
    await page.copy();
    expect(page.status()).toBe("Copied");
  });
});
