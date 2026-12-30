import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { prerender } from "react-dom/static";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/[locale]/page";
import type { Locale } from "@/i18n/routing";
import { resourceIcons, type Resource } from "@/lib/content";
import { messages } from "@/lib/messages";

const current = vi.hoisted(() => ({ locale: "en" as Locale, resources: [] as Resource[] }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

vi.mock("@/lib/content", async (importOriginal) => ({
  resourceIcons: (await importOriginal<typeof import("@/lib/content")>()).resourceIcons,
  works: [],
  get resources() {
    return current.resources;
  },
}));

vi.mock("@/lib/posts", () => ({ loadPosts: () => [] }));

const resource = (name: string, more: Partial<Resource> = {}): Resource => ({
  title: { en: `Title ${name}`, "pt-br": `Título ${name}` },
  icon: "book",
  label: { en: `ENG / ${name}`, "pt-br": `PT / ${name}` },
  published: true,
  ...more,
});

async function home(resources: Resource[], locale: Locale = "en") {
  current.resources = resources;
  current.locale = locale;
  const html = await new Response((await prerender(<HomePage />)).prelude).text();
  return new JSDOM(html).window.document;
}

/** The row of each resource, as rendered on the home page. */
const rows = async (resources: Resource[], locale?: Locale) => [
  ...(await home(resources, locale)).querySelectorAll("section[aria-labelledby=resources] > ul > li"),
];

describe("Resources (PRD §6.6)", () => {
  it.each([
    ["en", "Resources"],
    ["pt-br", "Recursos"],
  ] as const)("follows Work with me, with its title in %s", async (locale, title) => {
    const document = await home([resource("01")], locale);
    const section = document.querySelector(
      "main > section[aria-labelledby=work-with-me] + section[aria-labelledby=resources]",
    )!;
    expect(section.querySelector("h2#resources")!.textContent).toBe(title);
    expect(section.textContent).toContain("[R]");
  });

  it("is hidden when nothing is published", async () => {
    const document = await home([]);
    expect(document.querySelector("#resources, [aria-labelledby=resources]")).toBeNull();
    expect(document.body.textContent).not.toContain("Resources");
  });

  it.each([
    ["en", ["Title 02", "Title 01"], ["ENG / 02", "ENG / 01"]],
    ["pt-br", ["Título 02", "Título 01"], ["PT / 02", "PT / 01"]],
  ] as const)("shows titles and mono labels in file order in %s", async (locale, titles, labels) => {
    const all = await rows([resource("02"), resource("01")], locale);
    const texts = (selector: string) => all.map((row) => row.querySelector(selector)!.textContent);
    expect(texts(".type-body")).toEqual(titles);
    expect(texts(".type-mono-label")).toEqual(labels);
  });

  it("starts each row with its own icon, hidden from screen readers", async () => {
    const all = await rows(resourceIcons.map((icon) => resource(icon, { icon })));
    const icons = all.map((row) => row.querySelector("[aria-hidden=true]:first-child > svg")!);
    expect(icons.map((icon) => icon.getAttribute("data-icon"))).toEqual([...resourceIcons]);
    const drawings = icons.map((icon) => icon.querySelector("path")!.getAttribute("d"));
    expect(new Set(drawings).size).toBe(resourceIcons.length);
  });

  it("opens a resource with a url in a new tab, with the hover effect", async () => {
    const [row] = await rows([resource("01", { url: "https://example.com/book" })]);
    const link = row.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("https://example.com/book");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener");
    // The hover effect itself is covered in ui.test.tsx.
    expect(link.classList).toContain("group/link");
  });

  it("has no link, arrow or hover effect without a url", async () => {
    const [row] = await rows([resource("01")]);
    expect(row.querySelector("a, button, .group\\/link, [class*=' hover:']")).toBeNull();
    expect(row.querySelectorAll("svg")).toHaveLength(1);
  });
});
