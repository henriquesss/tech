import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkPosts, parsePost } from "@/lib/posts";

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

describe("the check of every post", () => {
  const project = join(import.meta.dirname, "..");
  let root: string;
  const write = (path: string, source: string) =>
    writeFileSync(join(root, "content/blog", path), source);

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "posts-"));
    for (const locale of ["en", "pt-br"]) {
      mkdirSync(join(root, "content/blog", locale), { recursive: true });
      write(`${locale}/.gitkeep`, "");
      write(`${locale}/good.md`, post());
    }
  });
  afterEach(() => rmSync(root, { recursive: true }));

  it("accepts valid posts and ignores other files", () => {
    expect(() => checkPosts(root)).not.toThrow();
  });

  it.each(["en", "pt-br"])("names an invalid file in %s", (locale) => {
    write(`${locale}/bad.md`, "Hello");
    expect(() => checkPosts(root)).toThrow(`content/blog/${locale}/bad.md: `);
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
