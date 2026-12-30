import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { act, type ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { compile } from "tailwindcss";
import { afterEach, describe, expect, it, vi } from "vitest";
import LocaleLayout from "@/app/[locale]/layout";
import { ThemeToggle } from "@/components/theme-toggle";

type Theme = "light" | "dark";

const root = join(import.meta.dirname, "..");

const render = (Layout = LocaleLayout, Toggle = ThemeToggle) =>
  Layout({
    children: <Toggle label="Switch theme" />,
    params: Promise.resolve({ locale: "en" }),
  }) as Promise<ReactElement>;

/** Loads the server's HTML in a browser and runs its inline scripts, but not React. */
async function load({ system, stored }: { system: Theme; stored?: string }) {
  let dark = system === "dark";
  const listeners = new Set<(event: { matches: boolean }) => void>();
  const media = {
    get matches() {
      return dark;
    },
    addListener: (listener: () => void) => listeners.add(listener),
    removeListener: (listener: () => void) => listeners.delete(listener),
  };

  const { window } = new JSDOM(`<!DOCTYPE html>${renderToString(await render())}`, {
    url: "https://henriques.tech/",
    runScripts: "dangerously",
    beforeParse(window) {
      window.matchMedia = () => media as unknown as MediaQueryList;
      if (stored) window.localStorage.setItem("theme", stored);
    },
  });

  return {
    window,
    theme: () => window.document.documentElement.dataset.theme,
    changeSystem(theme: Theme) {
      dark = theme === "dark";
      listeners.forEach((listener) => listener({ matches: dark }));
    },
  };
}

/** Loads the page and starts React, as a visitor's browser does. */
async function open(options: Parameters<typeof load>[0]) {
  const browser = await load(options);
  const { window } = browser;
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", window.document);
  vi.stubGlobal("localStorage", window.localStorage);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  const { hydrateRoot } = await import("react-dom/client");
  // next-themes checks for a window once, when it is imported. Import it again.
  vi.resetModules();
  const page = await render(
    (await import("@/app/[locale]/layout")).default,
    (await import("@/components/theme-toggle")).ThemeToggle,
  );
  const errors: unknown[] = [];
  await act(async () => {
    const app = hydrateRoot(window.document, page, {
      onRecoverableError: (error) => errors.push(error),
    });
    cleanup.push(() => act(async () => app.unmount()));
  });
  expect(errors).toEqual([]);

  return {
    ...browser,
    toggle: () => act(async () => window.document.querySelector("button")!.click()),
    changeSystem: (theme: Theme) => act(async () => browser.changeSystem(theme)),
  };
}

const cleanup: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const task of cleanup.splice(0)) await task();
  vi.unstubAllGlobals();
});

describe("theme (PRD §6.1)", () => {
  it("uses next-themes 0.4.x", () => {
    const { dependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    expect(dependencies["next-themes"]).toMatch(/^[\^~]?0\.4\.\d+$/);
  });

  it.each<{ system: Theme; stored?: string; expected: Theme }>([
    { system: "light", expected: "light" },
    { system: "dark", expected: "dark" },
    { system: "light", stored: "dark", expected: "dark" },
    { system: "dark", stored: "light", expected: "light" },
  ])(
    "is right before React loads: system $system, stored $stored",
    async ({ expected, ...options }) => {
      expect((await load(options)).theme()).toBe(expected);
    },
  );

  it("sets the theme before any content, so nothing is painted without it", async () => {
    const html = renderToString(await render());
    const script = html.indexOf("<script");
    expect(script).toBeGreaterThan(-1);
    expect(script).toBeLessThan(html.indexOf('class="column"'));
    // A deferred or external script would run too late.
    expect(html.slice(script)).toMatch(/^<script>/);
  });

  it("keeps following the system until the visitor chooses", async () => {
    const page = await open({ system: "light" });
    expect(page.theme()).toBe("light");
    await page.changeSystem("dark");
    expect(page.theme()).toBe("dark");
    expect(page.window.localStorage.getItem("theme")).toBeNull();
  });

  it.each<[Theme, Theme]>([
    ["light", "dark"],
    ["dark", "light"],
  ])("switches from a %s system theme to %s and remembers it", async (system, chosen) => {
    const page = await open({ system });
    await page.toggle();
    expect(page.theme()).toBe(chosen);

    const stored = page.window.localStorage.getItem("theme") ?? undefined;
    expect((await load({ system, stored })).theme()).toBe(chosen);

    await page.toggle();
    expect(page.theme()).toBe(system);
  });

  it("keeps a manual choice when the system theme changes", async () => {
    const page = await open({ system: "dark", stored: "light" });
    await page.changeSystem("light");
    await page.changeSystem("dark");
    expect(page.theme()).toBe("light");
  });
});

describe("theme toggle icon (PRD §5.5)", () => {
  /** The CSS generated for the toggle's own classes, on one line. */
  async function styles() {
    const html = renderToString(<ThemeToggle label="Switch theme" />);
    const classes = [...html.matchAll(/class="([^"]+)"/g)].flatMap(([, names]) =>
      names.replaceAll("&amp;", "&").split(" "),
    );
    const compiler = await compile(readFileSync(join(root, "app/globals.css"), "utf8"), {
      loadStylesheet: async (_id, base) => {
        const path = join(root, "node_modules/tailwindcss/index.css");
        return { path, base, content: readFileSync(path, "utf8") };
      },
    });
    return compiler.build(classes).replace(/\s+/g, " ");
  }

  it("cross-fades and rotates in 200 ms, ease-out", async () => {
    const css = await styles();
    expect(css).toContain("transition-property: opacity,transform;");
    expect(css).toContain("transition-duration: 200ms;");
    expect(css).toMatch(/\.dark\\:opacity-0:where\(\[data-theme="dark"\][^{]*\{ opacity: 0%;/);
    expect(css).toMatch(/\.not-dark\\:opacity-0:not\(:where\([^{]*\{ opacity: 0%;/);
    expect(css).toContain("transform: rotate(90deg);");
    expect(css).toContain("transform: rotate(-90deg);");
  });

  it("only rotates when reduced motion is not requested", async () => {
    const css = await styles();
    const rotations = css.match(/[^{}]*\{[^{}]*\{ transform: rotate/g) ?? [];
    expect(rotations).toHaveLength(2);
    for (const rotation of rotations) {
      expect(rotation).toContain("@media (prefers-reduced-motion: no-preference)");
    }
  });
});
