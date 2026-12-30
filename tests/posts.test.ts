import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listPosts } from "@/lib/post-list";
import { loadPosts, parsePost } from "@/lib/posts";

const file = "content/blog/en/a-post.md";
const required = {
  title: '"A post"',
  description: '"What it says"',
  date: "2026-10-22",
  draft: "false",
};

const post = (fields: Record<string, string | undefined> = {}, body = "Hello") => {
  const lines = Object.entries({ ...required, ...fields })
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join("\n")}\n---\n\n${body}\n`;
};
const parse = (source: string) => parsePost(file, source);

describe("front matter (PRD §6.4)", () => {
  it("accepts the required fields alone", () => {
    expect(parse(post())).toEqual({
      title: "A post",
      description: "What it says",
      date: "2026-10-22",
      draft: false,
      body: expect.stringContaining("Hello"),
    });
  });

  it("accepts every optional field", () => {
    const source = post({
      updated: "2026-11-02",
      tags: '["ai", "process"]',
      cover: "/images/blog/a.jpg  # a comment",
    });
    expect(parse(source)).toMatchObject({
      updated: "2026-11-02",
      tags: ["ai", "process"],
      cover: "/images/blog/a.jpg",
    });
  });

  it("accepts Windows line endings", () => {
    expect(parse(post().replaceAll("\n", "\r\n"))).toMatchObject({ title: "A post" });
  });

  it.each(["title", "description", "date", "draft"])("requires %s", (field) => {
    expect(() => parse(post({ [field]: undefined }))).toThrow(`${file}: field "${field}": `);
  });

  it.each([
    ["an empty title", { title: '""' }, "title"],
    ["a title that isn't text", { title: "2026" }, "title"],
    ["a date in another format", { date: "22.10.26" }, "date"],
    ["a date that doesn't exist", { date: "2026-02-30" }, "date"],
    ["an invalid updated date", { updated: "soon" }, "updated"],
    ["tags that aren't a list", { tags: "ai" }, "tags"],
    ["a tag that isn't text", { tags: '["ai", 2]' }, "tags.1"],
    ["a cover from another site", { cover: "https://a.com/a.jpg" }, "cover"],
    ["draft as text", { draft: '"false"' }, "draft"],
    ["a misspelled field", { udpated: "2026-11-02" }, "udpated"],
  ])("rejects %s, naming the file and field", (_, fields, field) => {
    expect(() => parse(post(fields))).toThrow(`${file}: field "${field}": `);
  });

  it("checks drafts too", () => {
    expect(() => parse(post({ draft: "true", date: "soon" }))).toThrow(`${file}: field "date"`);
  });

  it("lists every problem at once", () => {
    expect(() => parse(post({ title: undefined, date: "soon" }))).toThrow(/"title"[^]*"date"/);
  });

  it.each([
    ["no front matter", "Hello"],
    ["an empty file", ""],
    ["empty front matter", "---\n---\nHello"],
    ["front matter without fields", "---\njust text\n---\nHello"],
    ["broken YAML", '---\ntitle: "A post\n---\nHello'],
    ["front matter that never ends", "---\ntitle: A post\n\nHello: [\n"],
  ])("rejects %s, naming the file", (_, source) => {
    expect(() => parse(source)).toThrow(`Invalid content:\n${file}: `);
  });

  it("never runs JavaScript front matter", () => {
    expect(() => parse("---js\nglobalThis.ran = true\n---\nHello")).toThrow(`${file}: must start`);
    expect(globalThis).not.toHaveProperty("ran");
  });

  it.each([
    ["title", post({ title: "TODO" })],
    ["tags.0", post({ tags: "[TODO]" })],
    ["body", post({}, "Text. TODO: more")],
  ])("rejects TODO in the %s of a published post", (field, source) => {
    expect(() => parse(source)).toThrow(
      `${file}: field "${field}": a published item can't contain TODO`,
    );
  });

  it("accepts TODO in a draft", () => {
    expect(parse(post({ title: "TODO", draft: "true" }, "TODO"))).toMatchObject({ draft: true });
  });
});

let root: string;
const write = (path: string, source: string) =>
  writeFileSync(join(root, "content/blog", path), source);

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "posts-"));
  for (const locale of ["en", "pt-br"]) {
    mkdirSync(join(root, "content/blog", locale), { recursive: true });
    write(`${locale}/.gitkeep`, "");
  }
});
afterEach(() => rmSync(root, { recursive: true }));

describe("the check of every post", () => {
  const project = join(import.meta.dirname, "..");

  beforeEach(() => {
    for (const locale of ["en", "pt-br"]) write(`${locale}/good.md`, post());
  });

  it("accepts valid posts and ignores other files", () => {
    expect(() => loadPosts(root)).not.toThrow();
  });

  it.each(["en", "pt-br"])("names an invalid file in %s", (locale) => {
    write(`${locale}/bad.md`, "Hello");
    expect(() => loadPosts(root)).toThrow(`content/blog/${locale}/bad.md: `);
  });

  it("rejects a file name that can't be an address", () => {
    write("en/My Post.md", post());
    expect(() => loadPosts(root)).toThrow("content/blog/en/My Post.md: the file name must be ");
  });

  it("rejects an invalid draft, even where drafts are hidden", () => {
    write("en/bad.md", post({ draft: "true", date: "soon" }));
    expect(() => loadPosts(root, false)).toThrow('content/blog/en/bad.md: field "date"');
  });

  it("runs when the file is loaded, also with plain Node.js", () => {
    const code = `import(${JSON.stringify(join(project, "lib/posts.ts"))})`;
    const load = () =>
      execFileSync(process.execPath, ["-e", code], { cwd: root, encoding: "utf8", stdio: "pipe" });
    expect(load).not.toThrow();
    write("en/bad.md", "Hello");
    expect(load).toThrow("content/blog/en/bad.md: ");
  });

  it("is loaded by the layout of every page, so the build fails on an invalid post", () => {
    expect(readFileSync(join(project, "app/[locale]/layout.tsx"), "utf8")).toContain(
      'import "@/lib/posts"',
    );
  });
});

describe("loading posts (PRD §6.4)", () => {
  afterEach(() => vi.unstubAllEnvs());
  const slugs = () => loadPosts(root).map(({ slug }) => slug);

  it("reads both languages, with the file name as slug", () => {
    write("en/a-post.md", post({ title: "Hello" }));
    write("pt-br/a-post.md", post({ title: "Olá" }));
    expect(loadPosts(root)).toMatchObject([
      { locale: "en", slug: "a-post", title: "Hello" },
      { locale: "pt-br", slug: "a-post", title: "Olá" },
    ]);
  });

  it("returns nothing when there are no posts", () => {
    expect(loadPosts(root)).toEqual([]);
  });

  it("sorts newest first across languages, then by slug", () => {
    write("en/a-old.md", post({ date: "2025-12-31", updated: "2026-12-01" }));
    write("en/c-same-day.md", post({ date: "2026-02-01" }));
    write("pt-br/b-same-day.md", post({ date: "2026-02-01" }));
    write("pt-br/d-new.md", post({ date: "2026-10-01" }));
    expect(slugs()).toEqual(["d-new", "b-same-day", "c-same-day", "a-old"]);
  });

  it.each([
    ["development", ["a-draft", "b-published"]],
    ["production", ["b-published"]],
    ["test", ["b-published"]],
    [undefined, ["b-published"]],
  ])("with NODE_ENV %s, returns %j", (env, expected) => {
    write("en/a-draft.md", post({ draft: "true" }));
    write("en/b-published.md", post());
    vi.stubEnv("NODE_ENV", env);
    expect(slugs()).toEqual(expected);
  });
});

describe("the post list of a language (PRD §6.4)", () => {
  const list = (locale: "en" | "pt-br", showDrafts = false) =>
    listPosts(locale, loadPosts(root, showDrafts)).map(({ title, href, tag }) => ({
      title,
      href,
      tag,
    }));

  it("shows a translated post once, in the list's language and without a tag", () => {
    write("en/both.md", post({ title: "Hello" }));
    write("pt-br/both.md", post({ title: "Olá" }));
    expect(list("en")).toEqual([{ title: "Hello", href: "/blog/both", tag: undefined }]);
    expect(list("pt-br")).toEqual([{ title: "Olá", href: "/pt-br/blog/both", tag: undefined }]);
  });

  it("tags an English-only post EN in the Portuguese list and links to the English page", () => {
    write("en/only.md", post({ title: "Hello" }));
    expect(list("en")).toEqual([{ title: "Hello", href: "/blog/only", tag: undefined }]);
    expect(list("pt-br")).toEqual([{ title: "Hello", href: "/blog/only", tag: "EN" }]);
  });

  it("tags a Portuguese-only post PT in the English list and links to the Portuguese page", () => {
    write("pt-br/only.md", post({ title: "Olá" }));
    expect(list("pt-br")).toEqual([{ title: "Olá", href: "/pt-br/blog/only", tag: undefined }]);
    expect(list("en")).toEqual([{ title: "Olá", href: "/pt-br/blog/only", tag: "PT" }]);
  });

  it("uses a draft translation only where drafts are visible", () => {
    write("en/half.md", post({ title: "Hello" }));
    write("pt-br/half.md", post({ title: "Olá", draft: "true" }));
    expect(list("pt-br")).toEqual([{ title: "Hello", href: "/blog/half", tag: "EN" }]);
    expect(list("pt-br", true)).toEqual([
      { title: "Olá", href: "/pt-br/blog/half", tag: undefined },
    ]);
  });

  it("keeps untranslated posts in date order", () => {
    write("pt-br/new.md", post({ title: "Three", date: "2026-03-01" }));
    write("en/middle.md", post({ title: "Two", date: "2026-02-01" }));
    write("pt-br/old.md", post({ title: "One", date: "2026-01-01" }));
    expect(list("pt-br").map(({ title }) => title)).toEqual(["Three", "Two", "One"]);
  });
});
