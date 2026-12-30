import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/button";
import { Card, CardImage, InverseCard } from "@/components/card";
import { Pill } from "@/components/pill";
import { Row } from "@/components/row";
import { SectionHeader } from "@/components/section-header";
import { TextLink } from "@/components/text-link";

const root = join(import.meta.dirname, "..");
const globals = readFileSync(join(root, "app/globals.css"), "utf8");
const tailwind = readFileSync(join(root, "node_modules/tailwindcss/index.css"), "utf8");

const render = (element: ReactElement) =>
  new JSDOM(renderToStaticMarkup(element)).window.document.body;

type Declaration = { path: string; property: string; value: string };

/** Every declaration Tailwind generates for one element's classes, with the selectors around it. */
async function styles(element: Element): Promise<Declaration[]> {
  const compiler = await compile(globals, {
    loadStylesheet: async (_id, base) => ({ path: "tailwind.css", base, content: tailwind }),
  });
  const css = compiler.build([...element.classList]).replace(/\/\*[\s\S]*?\*\//g, "");
  const path: string[] = [];
  const found: Declaration[] = [];
  for (const [, text, end] of css.matchAll(/([^{};]*)([{};])/g)) {
    if (end === "{") path.push(text.trim());
    else if (end === "}") path.pop();
    else if (path[0] === "@layer utilities") {
      const [property, ...value] = text.split(":");
      found.push({ path: path.join(" "), property: property.trim(), value: value.join(":").trim() });
    }
  }
  return found;
}

const isEffect = ({ path }: Declaration) => /:hover|:focus-visible/.test(path);

/** The values an element gets for a property while hovered, and while focused. */
async function effect(element: Element, property: string) {
  const all = (await styles(element)).filter((d) => isEffect(d) && d.property === property);
  const values = (state: string) => [
    ...new Set(all.filter((d) => d.path.includes(state)).map((d) => d.value)),
  ];
  return { hover: values(":hover"), focus: values(":focus-visible") };
}

const both = (...values: string[]) => ({ hover: values, focus: values });

/** The resting value of a property. */
async function base(element: Element, property: string) {
  return (await styles(element)).filter((d) => !isEffect(d) && d.property === property).at(-1)
    ?.value;
}

describe("section header (PRD §5.4)", () => {
  const header = render(<SectionHeader id="work" title="Selected work" label="W" />)
    .firstElementChild!;

  it("has the title first, then a mono label hidden from screen readers", () => {
    const [title, label] = header.children;
    expect(title.outerHTML).toMatch(/^<h2 id="work"/);
    expect(title.textContent).toBe("Selected work");
    expect(label.textContent).toBe("[W]");
    expect(label.getAttribute("aria-hidden")).toBe("true");
    expect(label.classList).toContain("type-mono-label");
  });

  it("puts them at opposite ends with a rule underneath", async () => {
    expect(await base(header, "justify-content")).toBe("space-between");
    expect(await base(header, "border-bottom-width")).toBe("1px");
    expect(await base(header, "border-color")).toBe("var(--border)");
  });
});

describe("cards and pills (PRD §5.4)", () => {
  it("has a card with 24 px radius and padding", async () => {
    const card = render(<Card>Text</Card>).firstElementChild!;
    expect(await base(card, "border-radius")).toBe("24px");
    expect(await base(card, "padding")).toBe("24px");
    expect(await base(card, "background-color")).toBe("var(--bg)");
  });

  it("has a grey version", async () => {
    const card = render(<Card filled>Text</Card>).firstElementChild!;
    expect(await base(card, "background-color")).toBe("var(--surface)");
  });

  it("has an inverse card with 32 px radius and padding", async () => {
    const card = render(<InverseCard>Text</InverseCard>).firstElementChild!;
    expect(await base(card, "border-radius")).toBe("32px");
    expect(await base(card, "padding")).toBe("32px");
    expect(await base(card, "background-color")).toBe("var(--inverse-bg)");
    expect(await base(card, "color")).toBe("var(--inverse-text)");
  });

  it("has a rounded pill in the mono font", async () => {
    const pill = render(<Pill>AI</Pill>).firstElementChild!;
    expect(pill.textContent).toBe("AI");
    expect(await base(pill, "border-radius")).toBe("calc(infinity * 1px)");
    expect(await base(pill, "font-family")).toBe("var(--font-mono)");
  });
});

describe("row (PRD §9)", () => {
  it("wraps a long title or label, so it never widens the page", async () => {
    const link = render(row("/blog/post")).querySelector("a")!;
    const [, title, label] = link.children;
    // The title keeps some room, however long the label is.
    expect(await base(title, "min-width")).toBe("calc(2 / 5 * 100%)");
    expect(await base(title, "overflow-wrap")).toBe("break-word");
    expect(await base(label, "flex-shrink")).toBeUndefined();
    expect(await base(label, "overflow-wrap")).toBe("anywhere");
  });
});

describe("buttons and text links", () => {
  it("is a link with an href and a button without one", () => {
    const link = render(
      <Button href="https://example.com" target="_blank">
        Book
      </Button>,
    ).firstElementChild!;
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("https://example.com");
    expect(link.getAttribute("target")).toBe("_blank");

    expect(render(<Button>Copy</Button>).firstElementChild!.outerHTML).toMatch(
      /^<button type="button"/,
    );
    expect(render(<Button type="submit">Send</Button>).firstElementChild!.outerHTML).toMatch(
      /^<button type="submit"/,
    );
  });

  it("shows the arrow only when asked, hidden from screen readers", () => {
    expect(render(<Button>Copy</Button>).querySelector("svg")).toBeNull();
    const arrow = render(<Button arrow>Book</Button>).querySelector("svg")!;
    expect(arrow.getAttribute("aria-hidden")).toBe("true");
  });

  it.each([
    ["primary", "--inverse-bg", "--inverse-text"],
    ["inverse", "--inverse-text", "--inverse-bg"],
  ] as const)("has a %s variant", async (variant, background, text) => {
    const button = render(<Button variant={variant}>Book</Button>).firstElementChild!;
    expect(await base(button, "background-color")).toBe(`var(${background})`);
    expect(await base(button, "color")).toBe(`var(${text})`);
    expect(await base(button, "font-weight")).toMatch(/500|--font-weight-medium/);
  });

  it("underlines text links", async () => {
    const link = render(<TextLink href="/privacy">Privacy</TextLink>).firstElementChild!;
    expect(link.getAttribute("href")).toBe("/privacy");
    expect(await base(link, "text-decoration-line")).toBe("underline");
    expect(await base(link, "text-decoration-color")).toBe("var(--border)");
  });
});

const card = (href?: string) => (
  <Card href={href}>
    <CardImage>
      <span />
    </CardImage>
  </Card>
);
const row = (href?: string) => (
  <ul>
    <Row href={href} icon={<svg />} title="Post" label="14.11.26" />
  </ul>
);

describe("hover and keyboard focus (PRD §5.5)", () => {
  it("darkens and raises a linked card, and scales its image inside the frame", async () => {
    const link = render(card("https://example.com")).querySelector("a")!;
    expect(await effect(link, "border-color")).toEqual(both("var(--muted)"));
    expect(await effect(link, "transform")).toEqual(both("translateY(-2px)"));

    const frame = link.firstElementChild!;
    expect(await base(frame, "overflow")).toBe("hidden");
    expect(await effect(frame.firstElementChild!, "transform")).toEqual(both("scale(1.02)"));
  });

  it("shifts a linked row's title 4 px and its arrow 2 px up and right", async () => {
    const link = render(row("/blog/post")).querySelector("a")!;
    const title = [...link.children].find((child) => child.textContent === "Post")!;
    expect(await effect(title, "transform")).toEqual(both("translateX(4px)"));
    const arrow = link.lastElementChild!.querySelector("svg")!;
    expect(await effect(arrow, "transform")).toEqual(both("translate(2px,-2px)"));
  });

  it.each(["primary", "inverse"] as const)("eases the %s button and moves its arrow", async (v) => {
    const button = render(
      <Button variant={v} arrow>
        Book
      </Button>,
    ).firstElementChild!;
    const background = await effect(button, "background-color");
    expect(background.hover.join()).toContain("85%");
    expect(background.focus).toEqual(background.hover);
    expect(await effect(button.querySelector("svg")!, "transform")).toEqual(
      both("translate(2px,-2px)"),
    );
  });

  it("darkens a text link's underline", async () => {
    const link = render(<TextLink href="/">Home</TextLink>).firstElementChild!;
    expect(await effect(link, "text-decoration-color")).toEqual(both("var(--text)"));
  });
});

describe("motion rules (PRD §5.5)", () => {
  const animated = [
    card("https://example.com"),
    row("/blog/post"),
    <Button key="button" arrow>
      Book
    </Button>,
    <TextLink key="link" href="/">
      Home
    </TextLink>,
  ].flatMap((element) => [...render(element).querySelectorAll("[class]")]);

  it("animates only transform and colors, in 200 ms, ease-out", async () => {
    let transitions = 0;
    for (const element of animated) {
      const all = await styles(element);
      for (const { value } of all.filter((d) => d.property === "transition-property")) {
        transitions++;
        for (const property of value.split(/,\s*/)) {
          expect(property).toMatch(/^(transform|color|fill|stroke|[a-z-]+-color|--tw-gradient-\w+)$/);
        }
        expect(await base(element, "transition-duration")).toBe("200ms");
        expect(await base(element, "transition-timing-function")).toMatch(/ease-out|0, 0, 0\.2, 1/);
      }
      for (const { property } of all.filter(isEffect)) {
        expect(property).toMatch(/^(transform|[a-z-]+-color)$/);
      }
    }
    expect(transitions).toBeGreaterThanOrEqual(7);
  });

  it("removes movement, but not color changes, with prefers-reduced-motion", async () => {
    const effects = (await Promise.all(animated.map(styles))).flat().filter(isEffect);
    const noPreference = "@media (prefers-reduced-motion: no-preference)";
    const moves = effects.filter((d) => d.property === "transform");
    const colors = effects.filter((d) => d.property !== "transform");
    expect(moves.length).toBeGreaterThan(0);
    expect(colors.length).toBeGreaterThan(0);
    for (const { path } of moves) expect(path).toContain(noPreference);
    for (const { path } of colors) expect(path).not.toContain("prefers-reduced-motion");
  });

  it.each([
    ["card", card()],
    ["row", row()],
  ])("gives a %s without a link no effect", async (_name, element) => {
    const body = render(element);
    // Effects on children only apply inside a `group/link`, which only links have.
    expect(body.querySelector("a, .group\\/link")).toBeNull();
    for (const child of body.querySelectorAll("[class]")) {
      for (const { path } of (await styles(child)).filter(isEffect)) {
        expect(path).toContain(".group\\/link");
      }
    }
  });

  it("gives a row without a link no arrow", () => {
    expect(render(row()).querySelectorAll("svg")).toHaveLength(1);
    expect(render(row("/blog/post")).querySelectorAll("svg")).toHaveLength(2);
  });
});
