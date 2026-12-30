import { JSDOM } from "jsdom";
import { createTranslator } from "next-intl";
import { prerender } from "react-dom/static";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/[locale]/page";
import type { Locale } from "@/i18n/routing";
import type { Work } from "@/lib/content";
import { messages } from "@/lib/messages";

const current = vi.hoisted(() => ({ locale: "en" as Locale, works: [] as Work[] }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: "site") =>
    createTranslator({ locale: current.locale, messages: messages[current.locale], namespace }),
}));

vi.mock("@/lib/content", () => ({
  get works() {
    return current.works;
  },
  resources: [],
}));

vi.mock("@/lib/posts", () => ({ loadPosts: () => [] }));

const text = (value: string) => ({ en: value, "pt-br": `${value} (pt)` });
const fields = (id: string) => ({
  id,
  title: text(`Title ${id}`),
  description: text(`Description ${id}`),
  label: text(`Label ${id}`),
  published: true,
});
const featured = (id: string): Work => ({ ...fields(id), variant: "featured", tags: ["One", "Two"] });
const compact = (id: string): Work => ({ ...fields(id), variant: "compact" });
const image = (id: string): Work => ({
  ...fields(id),
  variant: "image",
  image: { src: `/images/works/${id}.jpg`, alt: text(`Picture ${id}`) },
});

async function home(works: Work[], locale: Locale = "en") {
  current.works = works;
  current.locale = locale;
  const html = await new Response((await prerender(<HomePage />)).prelude).text();
  return new JSDOM(html).window.document;
}

/** The list item of each work, as rendered on the home page. */
const items = async (works: Work[], locale?: Locale) => [
  ...(await home(works, locale)).querySelectorAll("section[aria-labelledby=selected-work] > ul > li"),
];

beforeEach(() => {
  current.locale = "en";
});

describe("Selected work (PRD §6.3)", () => {
  it.each([
    ["en", "Selected work"],
    ["pt-br", "Trabalhos selecionados"],
  ] as const)("follows the hero, with its title in %s", async (locale, title) => {
    const document = await home([compact("a")], locale);
    const section = document.querySelector("main > section:nth-child(2)")!;
    expect(section.querySelector("h2#selected-work")!.textContent).toBe(title);
    expect(section.textContent).toContain("[W]");
  });

  it("is hidden when nothing is published", async () => {
    const document = await home([]);
    expect(document.querySelector("#selected-work, [aria-labelledby=selected-work]")).toBeNull();
    expect(document.body.textContent).not.toContain("Selected work");
  });

  it("shows the works in file order", async () => {
    const titles = async (works: Work[]) =>
      (await items(works)).map((item) => item.querySelector("h3")!.textContent);
    expect(await titles([featured("a"), image("b"), compact("c")])).toEqual([
      "Title a",
      "Title b",
      "Title c",
    ]);
    expect(await titles([compact("c"), featured("a")])).toEqual(["Title c", "Title a"]);
  });

  it.each(["en", "pt-br"] as const)("shows every text in %s", async (locale) => {
    for (const item of await items([featured("a"), image("b"), compact("c")], locale)) {
      const id = item.querySelector("h3")!.textContent!.split(" ")[1];
      for (const field of ["Title", "Description", "Label"]) {
        expect(item.textContent).toContain(text(`${field} ${id}`)[locale]);
      }
      expect(item.textContent!.includes("(pt)")).toBe(locale === "pt-br");
    }
  });
});

describe("variants", () => {
  it("has a grey featured card with tag pills", async () => {
    const [item] = await items([featured("a")]);
    expect(item.firstElementChild!.classList).toContain("bg-surface");
    expect([...item.querySelectorAll("li")].map((tag) => tag.textContent)).toEqual(["One", "Two"]);
    expect(item.querySelector("li > .rounded-full")).not.toBeNull();
  });

  it("has no tag list on a featured card without tags", async () => {
    for (const tags of [undefined, []]) {
      const [item] = await items([{ ...featured("a"), tags }]);
      expect(item.querySelector("ul")).toBeNull();
    }
  });

  it.each([image("a"), compact("a")])("shows tags on featured cards only", async (work) => {
    const [item] = await items([{ ...work, tags: ["One"] }]);
    expect(item.textContent).not.toContain("One");
    expect(item.firstElementChild!.classList).toContain("bg-bg");
  });

  it.each([
    ["en", "Picture a"],
    ["pt-br", "Picture a (pt)"],
  ] as const)("has a 16:9 picture on top, with alt text in %s", async (locale, alt) => {
    const [item] = await items([image("a")], locale);
    const frame = item.firstElementChild!.firstElementChild!;
    expect(frame.classList).toContain("aspect-video");
    const picture = frame.querySelector("img")!;
    expect(picture.getAttribute("alt")).toBe(alt);
    // Served by next/image, in several sizes.
    expect(picture.getAttribute("srcset")).toContain(
      `/_next/image?url=${encodeURIComponent("/images/works/a.jpg")}`,
    );
    expect(picture.getAttribute("sizes")).toContain("512px");
  });
});

describe("width from 640 px", () => {
  it.each([
    ["two compact works share a row", [compact("a"), compact("b")], "half half"],
    ["a lone compact work is full width", [compact("a")], "full"],
    ["separated compact works are full width", [compact("a"), image("b"), compact("c")], "full full full"],
    ["a third compact work is full width", [compact("a"), compact("b"), compact("c")], "half half full"],
    [
      "a pair can follow other works",
      [featured("a"), image("b"), compact("c"), compact("d")],
      "full full half half",
    ],
  ])("%s", async (_, works, widths) => {
    const all = await items(works);
    expect(all[0].parentElement!.classList).toContain("grid-cols-1");
    expect(all[0].parentElement!.classList).toContain("sm:grid-cols-2");
    expect(
      all.map((item) => (item.classList.contains("sm:col-span-2") ? "full" : "half")).join(" "),
    ).toBe(widths);
  });
});

describe("links", () => {
  it.each([featured("a"), image("a"), compact("a")])(
    "opens a $variant work with a url in a new tab",
    async (work) => {
      const [item] = await items([{ ...work, url: "https://example.com/work" }]);
      const card = item.firstElementChild!;
      expect(card.tagName).toBe("A");
      expect(card.getAttribute("href")).toBe("https://example.com/work");
      expect(card.getAttribute("target")).toBe("_blank");
      // The hover effect itself is covered in ui.test.tsx.
      expect(card.classList).toContain("group/link");
    },
  );

  it.each([featured("a"), image("a"), compact("a")])(
    "has no link or hover effect on a $variant work without a url",
    async (work) => {
      const [item] = await items([work]);
      expect(item.querySelector("a, button, .group\\/link, [class*=' hover:']")).toBeNull();
    },
  );
});
