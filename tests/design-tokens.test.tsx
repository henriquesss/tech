import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import LocaleLayout from "@/app/[locale]/layout";

const root = join(import.meta.dirname, "..");
const css = readFileSync(join(root, "app/globals.css"), "utf8");

/** The CSS Tailwind generates from globals.css for these classes, on one line. */
async function build(...classes: string[]) {
  const compiler = await compile(css, {
    loadStylesheet: async (_id, base) => {
      const path = join(root, "node_modules/tailwindcss/index.css");
      return { path, base, content: readFileSync(path, "utf8") };
    },
  });
  return compiler.build(classes).replace(/\s+/g, " ");
}

/** Everything inside the braces of one class, including nested media queries. */
async function rule(name: string) {
  const output = await build(name);
  const start = output.indexOf(`.${name} {`);
  if (start === -1) throw new Error(`Tailwind generated nothing for "${name}"`);
  const open = output.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < output.length; i++) {
    if (output[i] === "{") depth++;
    if (output[i] === "}" && --depth === 0) return output.slice(open + 1, i).trim();
  }
  throw new Error(`Unclosed rule for "${name}"`);
}

const tokens = {
  bg: ["#ffffff", "#0a0a0a"],
  surface: ["#f5f5f5", "#171717"],
  border: ["#e5e5e5", "#262626"],
  text: ["#0a0a0a", "#fafafa"],
  muted: ["#525252", "#a3a3a3"],
  "inverse-bg": ["#0a0a0a", "#fafafa"],
  "inverse-text": ["#ffffff", "#0a0a0a"],
  "inverse-muted": ["#a3a3a3", "#525252"],
  "inverse-border": ["#525252", "#d4d4d4"],
} as const;

describe("color tokens (PRD §5.2)", () => {
  it.each(Object.entries(tokens))("defines %s in light and dark", (name, [light, dark]) => {
    expect(css).toContain(`  --${name}: light-dark(${light}, ${dark});`);
  });

  it.each([...Object.keys(tokens), "error"])("maps %s in Tailwind", async (name) => {
    expect(await rule(`bg-${name}`)).toBe(`background-color: var(--${name});`);
  });

  it("follows the system theme unless data-theme is set", () => {
    const flat = css.replace(/\s+/g, " ");
    expect(flat).toContain(":root { color-scheme: light dark;");
    expect(flat).toContain(':root[data-theme="light"] { color-scheme: light; }');
    expect(flat).toContain(':root[data-theme="dark"] { color-scheme: dark; }');
  });

  it("removes Tailwind's own palette", async () => {
    expect(await build("bg-blue-500", "text-red-600")).not.toMatch(/blue-500|red-600/);
  });

  it("has an error red with AA contrast on every page background", () => {
    const [, ...error] = css.match(/--error: light-dark\((#\w{6}), (#\w{6})\)/) ?? [];
    expect(error).toHaveLength(2);
    error.forEach((color, theme) => {
      expect(contrast(color, tokens.bg[theme])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(color, tokens.surface[theme])).toBeGreaterThanOrEqual(4.5);
    });
  });
});

describe("type styles (PRD §5.3)", () => {
  it.each([
    ["type-hero-lead", 18, 28, 400],
    ["type-section-title", 20, 28, 600],
    ["type-card-title", 16, 24, 600],
    ["type-body", 15, 24, 400],
    ["type-body-small", 13, 20, 400],
    ["type-mono-label", 12, 16, 400],
  ])("%s is %i / %i px, weight %i", async (name, size, lineHeight, weight) => {
    const style = await rule(name);
    expect(style).toContain(`font-size: ${size / 16}rem;`);
    expect(style).toContain(`line-height: ${lineHeight / 16}rem;`);
    expect(style).toContain(`font-weight: ${weight};`);
  });

  it.each([
    ["type-section-title", "-0.02em"],
    ["type-card-title", "-0.015em"],
  ])("%s is as tight as in LAYOUT.png", async (name, tracking) => {
    expect(await rule(name)).toContain(`letter-spacing: ${tracking};`);
  });

  it("draws text as light on macOS as in LAYOUT.png", () => {
    const body = css.match(/\n  body \{([^}]*)\}/)![1];
    expect(body).toContain("-webkit-font-smoothing: antialiased;");
    expect(body).toContain("-moz-osx-font-smoothing: grayscale;");
  });

  it("uses the mono font for labels", async () => {
    expect(await rule("type-mono-label")).toContain("font-family: var(--font-mono);");
  });

  it("has a tight hero title: 36 / 40 px, then 48 / 52 px from 640 px", async () => {
    const [small, large] = (await rule("type-hero-title")).split("@media (width >= 640px)");
    expect(small).toContain("font-size: 2.25rem; line-height: 2.5rem; font-weight: 500;");
    expect(small).toMatch(/letter-spacing: -0\.\d+em;/);
    expect(large).toContain("font-size: 3rem; line-height: 3.25rem;");
  });
});

describe("layout (PRD §5.4)", () => {
  it("is full width with 20 px padding and no guides under 640 px", async () => {
    const [small] = (await rule("column")).split("@media (width >= 640px)");
    expect(small).toContain("width: 100%;");
    expect(small).toContain("padding-inline: 20px;");
    expect(small).not.toMatch(/border|max-width/);
  });

  it("is 576 px with dashed guides and 512 px of content from 640 px", async () => {
    const [, large] = (await rule("column")).split("@media (width >= 640px)");
    expect(large).toContain("max-width: 576px;");
    expect(large).toContain("border-inline: 1px dashed var(--border);");
    // 576 - 2 × (31 + 1) = 512
    expect(large).toContain("padding-inline: 31px;");
  });

  it.each([
    ["gap-section", "gap: 64px;"], // Measured from LAYOUT.png.
    ["py-section", "padding-block: 64px;"],
    ["gap-cards", "gap: 16px;"],
    ["p-card", "padding: 24px;"],
    ["p-card-inverse", "padding: 32px;"],
    ["rounded-card", "border-radius: 24px;"],
    ["rounded-card-inverse", "border-radius: 32px;"],
    ["rounded-avatar", "border-radius: 16px;"],
  ])("%s sets %s", async (name, declaration) => {
    expect(await rule(name)).toBe(declaration);
  });

  it("puts every page inside the column", async () => {
    const page = await LocaleLayout({
      children: <main>Page</main>,
      params: Promise.resolve({ locale: "en" }),
    });
    expect(renderToStaticMarkup(page as ReactElement)).toContain(
      '<div class="column"><main>Page</main></div>',
    );
  });
});

/** WCAG contrast ratio between two #rrggbb colors. */
function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}
