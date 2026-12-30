import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import LocaleLayout from "@/app/[locale]/layout";

const css = readFileSync(join(import.meta.dirname, "../app/globals.css"), "utf8");

// The fonts load when the layout is imported, and Vitest clears recorded calls
// before each test, so the options are copied here.
const sansCalls = [...vi.mocked(Mona_Sans).mock.calls];
const monoCalls = [...vi.mocked(Geist_Mono).mock.calls];

describe("fonts (PRD §5.3)", () => {
  it.each([
    ["Mona Sans", sansCalls, "--font-sans", "--font-mona-sans"],
    ["Geist Mono", monoCalls, "--font-mono", "--font-geist-mono"],
  ])("loads %s without layout shift and maps it in Tailwind", (_name, calls, token, variable) => {
    expect(calls).toHaveLength(1);
    const [options] = calls[0];
    expect(options).toMatchObject({ subsets: ["latin"], display: "optional", variable });
    // Preloading is on by default. Without it, "optional" would rarely show the font.
    expect(options).not.toHaveProperty("preload", false);
    expect(css).toContain(`  ${token}: var(${variable});`);
  });

  it("falls back to a sans-serif font for text", () => {
    expect(sansCalls[0][0]?.fallback).toContain("sans-serif");
  });

  it("falls back to a monospaced font for labels", () => {
    const [options] = monoCalls[0];
    expect(options?.adjustFontFallback).toBe(false);
    expect(options?.fallback).toContain("monospace");
  });

  it("makes both fonts available to the whole page", async () => {
    const page = await LocaleLayout({
      children: null,
      params: Promise.resolve({ locale: "en" }),
    });
    expect(renderToStaticMarkup(page as ReactElement)).toContain(
      '<html lang="en" class="mona-sans-variable geist-mono-variable">',
    );
  });
});
