import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { act, type ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import LocaleLayout from "@/app/[locale]/layout";
import { locales } from "@/lib/locales";
import { config } from "@/proxy";

const root = join(import.meta.dirname, "..");
const script = "/_vercel/insights/script.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Vercel Web Analytics (PRD §6.12)", () => {
  it("uses @vercel/analytics 2.x", () => {
    const { dependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    expect(dependencies["@vercel/analytics"]).toMatch(/^[\^~]?2\.\d+\.\d+$/);
  });

  it.each(locales)("loads once on every page in %s", async (locale) => {
    const page = (await LocaleLayout({
      children: <main />,
      params: Promise.resolve({ locale }),
    })) as ReactElement;
    const { window } = new JSDOM(`<!DOCTYPE html>${renderToString(page)}`, {
      url: "https://henriques.tech/",
    });
    window.matchMedia = () =>
      ({ matches: false, addListener() {}, removeListener() {} }) as unknown as MediaQueryList;
    vi.stubGlobal("window", window);
    vi.stubGlobal("document", window.document);
    vi.stubGlobal("localStorage", window.localStorage);
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    // In any other environment the package loads its debug script instead.
    vi.stubEnv("NODE_ENV", "production");

    const errors: unknown[] = [];
    let app: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      app = hydrateRoot(window.document, page, {
        onRecoverableError: (error) => errors.push(error),
      });
    });

    const loaded = [...window.document.querySelectorAll<HTMLScriptElement>("script[src]")];
    expect(loaded.map((element) => element.getAttribute("src"))).toEqual([script]);
    expect(loaded[0].dataset.sdkn).toBe("@vercel/analytics/next");
    expect(errors).toEqual([]);
    await act(async () => app.unmount());
  });

  it("is not caught by the language proxy", () => {
    const matcher = new RegExp(`^${config.matcher}$`);
    expect(matcher.test("/blog")).toBe(true);
    expect(matcher.test(script)).toBe(false);
    expect(matcher.test("/_vercel/insights/view")).toBe(false);
  });
});
