import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseResources, parseWorks, resources, works } from "@/lib/content";
import { locales } from "@/lib/locales";

const root = join(import.meta.dirname, "..");
const both = (text: string) => ({ en: text, "pt-br": text });

const featured = {
  id: "first-work",
  variant: "featured",
  title: both("First work"),
  description: both("What was done"),
  label: both("2026"),
  tags: ["One", "Two"],
  published: true,
};
const image = {
  id: "second-work",
  variant: "image",
  title: both("Second work"),
  description: both("What was done"),
  label: both("Product"),
  image: { src: "/images/works/second.jpg", alt: both("A picture") },
  url: "https://example.com",
  published: true,
};
const compact = {
  id: "third-work",
  variant: "compact",
  title: both("Third work"),
  description: both("What was done"),
  label: both("Sprint"),
  published: true,
};
const resource = {
  title: both("A book"),
  icon: "book",
  label: both("ENG / 01"),
  url: "https://example.com/book",
  published: true,
};

const without = (item: object, field: string) =>
  Object.fromEntries(Object.entries(item).filter(([key]) => key !== field));

describe("works", () => {
  it("accepts every variant and keeps the file order", () => {
    expect(parseWorks([featured, image, compact])).toEqual([featured, image, compact]);
    expect(parseWorks([compact, featured])).toEqual([compact, featured]);
    expect(parseWorks([])).toEqual([]);
  });

  it("leaves out unpublished items, which may contain TODO", () => {
    const draft = { ...image, description: { en: "Text", "pt-br": "TODO" }, published: false };
    expect(parseWorks([draft, compact])).toEqual([compact]);
  });

  it.each(["id", "title", "description", "label", "published"])("requires %s", (field) => {
    expect(() => parseWorks([featured, without(compact, field)])).toThrow(
      new RegExp(`content/works\\.json: item 2 \\(".+"\\), field "${field}": `),
    );
  });

  it.each([
    ["a missing variant", without(compact, "variant"), "variant"],
    ["an unknown variant", { ...compact, variant: "huge" }, "variant"],
    ["a missing language", { ...compact, title: { en: "Third" } }, "title.pt-br"],
    ["an empty text", { ...compact, label: { en: " ", "pt-br": "x" } }, "label.en"],
    ["an id with capitals or spaces", { ...compact, id: "Third work" }, "id"],
    ["an image work without its image", without(image, "image"), "image"],
    ["an image without alt text", { ...image, image: { src: "/images/a.jpg" } }, "image.alt"],
    ["an image from another site", { ...image, image: { ...image.image, src: "//a.com/a.jpg" } }, "image.src"],
    ["an image on another variant", { ...compact, image: image.image }, "image"],
    ["an unsafe link", { ...compact, url: "javascript:alert(1)" }, "url"],
    ["a tag that isn't text", { ...featured, tags: ["One", 2] }, "tags.1"],
    ["a misspelled field", { ...compact, ulr: "https://example.com" }, "ulr"],
    ["published as text", { ...compact, published: "false" }, "published"],
  ])("rejects %s", (_, item, field) => {
    expect(() => parseWorks([item])).toThrow(`, field "${field}": `);
  });

  it("checks unpublished items too", () => {
    expect(() => parseWorks([{ ...compact, url: "nope", published: false }])).toThrow(
      'item 1 ("third-work"), field "url"',
    );
  });

  it("rejects an id used twice", () => {
    expect(() => parseWorks([compact, featured, { ...compact, published: false }])).toThrow(
      'item 3 ("third-work"), field "id": is already used by another item',
    );
  });

  it("lists every problem at once", () => {
    const broken = [{ ...compact, url: "nope" }, { ...featured, title: both("TODO") }];
    expect(() => parseWorks(broken)).toThrow(/"url"[^]*"title\.en"[^]*"title\.pt-br"/);
  });

  it.each([
    ["title.pt-br", { ...image, title: { en: "Second", "pt-br": "TODO" } }],
    ["description.en", { ...image, description: { en: "Text. TODO: more", "pt-br": "x" } }],
    ["image.alt.en", { ...image, image: { ...image.image, alt: { en: "TODO", "pt-br": "x" } } }],
    ["tags.0", { ...image, tags: ["TODO"] }],
    ["url", { ...image, url: "https://example.com/TODO" }],
  ])("rejects TODO in %s of a published item", (field, item) => {
    expect(() => parseWorks([item])).toThrow(
      `content/works.json: item 1 ("second-work"), field "${field}": a published item can't contain TODO`,
    );
  });

  it("accepts Portuguese words that contain the same letters", () => {
    const item = { ...compact, title: both("TODOS, MÉTODO e todo") };
    expect(parseWorks([item])).toEqual([item]);
  });

  it.each([[{}], [null], ["text"]])("rejects a file that isn't a list: %j", (data) => {
    expect(() => parseWorks(data)).toThrow("content/works.json: must be a list of items");
  });

  it("rejects an item that isn't an object", () => {
    expect(() => parseWorks([null])).toThrow("content/works.json: item 1: ");
  });
});

describe("resources", () => {
  it("accepts items with and without a link, in file order", () => {
    const plain = without(resource, "url");
    expect(parseResources([plain, resource])).toEqual([plain, resource]);
  });

  it("leaves out unpublished items, which may contain TODO", () => {
    expect(parseResources([{ ...resource, title: both("TODO"), published: false }])).toEqual([]);
  });

  it.each(["title", "icon", "label", "published"])("requires %s", (field) => {
    expect(() => parseResources([without(resource, field)])).toThrow(
      new RegExp(`content/resources\\.json: item 1.*, field "${field}": `),
    );
  });

  it("rejects an icon that has no drawing, and lists the valid ones", () => {
    expect(() => parseResources([{ ...resource, icon: "rocket" }])).toThrow(
      /item 1 \("A book"\), field "icon": .*book.*compass.*type.*flask/,
    );
  });

  it("names an item by its title", () => {
    expect(() => parseResources([{ ...resource, url: "nope" }])).toThrow(
      'content/resources.json: item 1 ("A book"), field "url": ',
    );
  });

  it("rejects TODO in a published item", () => {
    expect(() => parseResources([{ ...resource, label: { en: "x", "pt-br": "TODO" } }])).toThrow(
      'field "label.pt-br": a published item can\'t contain TODO',
    );
  });
});

// These hold for any content, so publishing an item never means editing a test.
describe("the content files", () => {
  const read = (file: string) => readFileSync(join(root, "content", file), "utf8");
  const posts = locales.flatMap((locale) =>
    readdirSync(join(root, "content/blog", locale))
      .filter((file) => file.endsWith(".md"))
      .map((file) => `blog/${locale}/${file}`),
  );

  it("load only the published works and resources", () => {
    const published = (file: string) =>
      JSON.parse(read(file)).filter((item: { published: boolean }) => item.published);
    expect(works).toEqual(published("works.json"));
    expect(resources).toEqual(published("resources.json"));
  });

  it("give every post a title, description, date and draft state", () => {
    for (const file of posts) {
      const frontMatter = read(file).match(/^---\n([^]*?)\n---\n/)?.[1];
      expect(frontMatter, file).toMatch(/^title: \S/m);
      expect(frontMatter, file).toMatch(/^description: \S/m);
      expect(frontMatter, file).toMatch(/^date: \d{4}-\d{2}-\d{2}$/m);
      expect(frontMatter, file).toMatch(/^draft: (true|false)$/m);
    }
  });

  it("keep posts with TODO text as drafts", () => {
    const unfinished = posts.filter((file) => /^(title|description): "?TODO|^TODO$/m.test(read(file)));
    for (const file of unfinished) expect(read(file), file).toMatch(/^draft: true$/m);
  });
});

describe("where content is loaded", () => {
  it("is checked by the layout of every page, so the build fails on invalid data", () => {
    expect(readFileSync(join(root, "app/[locale]/layout.tsx"), "utf8")).toContain(
      'import "@/lib/content"',
    );
  });

  it("can be loaded by scripts, with plain Node.js", () => {
    const code =
      'import("./lib/content.ts").then((c) => console.log(Array.isArray(c.works) && Array.isArray(c.resources)))';
    const output = execFileSync(process.execPath, ["-e", code], { cwd: root, encoding: "utf8" });
    expect(output.trim()).toBe("true");
  });
});
