import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aiPages } from "@/lib/ai-pages";
import { parseResources, parseWorks, resources, works } from "@/lib/content";
import { messages } from "@/lib/messages";
import { parsePost, type Post } from "@/lib/posts";

const project = join(import.meta.dirname, "..");
const both = (text: string) => ({ en: text, "pt-br": `${text} (pt)` });

const work = {
  id: "a-work",
  variant: "featured",
  title: both("A work"),
  description: both("What was done"),
  label: both("2026"),
  tags: ["One", "Two"],
  url: "https://example.com/work",
  published: true,
};
const book = {
  title: both("A book"),
  icon: "book",
  label: both("ENG / 01"),
  published: true,
};
const source = (title: string, draft = false) =>
  `---\ntitle: "${title}"\ndescription: "About ${title}"\ndate: 2026-10-22\ndraft: ${draft}\n---\n\nBody of ${title}\n`;
const post = (locale: Post["locale"], slug: string, title: string): Post => ({
  ...parsePost(`${slug}.md`, source(title)),
  slug,
  locale,
});

const empty = { works: [], resources: [], posts: [] };
const contentOf = (pathname: string, content: Parameters<typeof aiPages>[0] = empty) =>
  aiPages(content).find((page) => page.pathname === pathname)?.content;

describe("the pages of the AI files (PRD §7.1)", () => {
  it("lists every page once, with posts only in the languages they are written in", () => {
    const posts = [
      post("en", "both", "Hello"),
      post("pt-br", "both", "Olá"),
      post("pt-br", "only", "Só"),
    ];
    expect(aiPages({ ...empty, posts }).map(({ pathname, title }) => [pathname, title])).toEqual([
      ["/", "Lucas Henriques"],
      ["/pt-br", "Lucas Henriques"],
      ["/blog", "Writing — Lucas Henriques"],
      ["/pt-br/blog", "Textos — Lucas Henriques"],
      ["/blog/both", "Hello"],
      ["/pt-br/blog/both", "Olá"],
      ["/pt-br/blog/only", "Só"],
    ]);
  });

  it("gives a post its description and full text", () => {
    expect(aiPages({ ...empty, posts: [post("en", "a-post", "Hello")] }).at(-1)).toMatchObject({
      description: "About Hello",
      content: "Body of Hello",
    });
  });

  it.each([
    ["/", "en"],
    ["/pt-br", "pt-br"],
  ] as const)("describes role, location, availability and contact on %s", (pathname, locale) => {
    const page = aiPages(empty).find((item) => item.pathname === pathname);
    const { hero, workWithMe } = messages[locale];
    expect(page?.description).toBe(hero.availability);
    for (const { label, value } of [workWithMe.role, workWithMe.location, workWithMe.contract]) {
      expect(page?.content).toContain(`- ${label}: ${value}`);
    }
    expect(page?.content).toContain("**henrilab.**");
    expect(page?.content).not.toMatch(/<\/?strong>/);
    expect(page?.content).toContain("(https://henriques.tech/AGENTS.md)");
    expect(page?.content).toContain("(https://calendly.com/henriques-pessoal/30min)");
  });

  it.each([
    ["/", ""],
    ["/pt-br", " (pt)"],
  ])("lists works and resources on %s, in its language", (pathname, suffix) => {
    const content = contentOf(pathname, {
      works: parseWorks([work]),
      resources: parseResources([book, { ...book, url: "https://example.com/book" }]),
      posts: [],
    });
    expect(content).toContain(
      `### [A work${suffix}](https://example.com/work)\n\n2026${suffix}\n\nWhat was done${suffix}\n\nOne, Two`,
    );
    expect(content).toContain(
      `- A book${suffix} (ENG / 01${suffix})\n- [A book${suffix}](https://example.com/book) (ENG / 01${suffix})`,
    );
  });

  it("links posts from the home page and the blog, untranslated ones to the other language", () => {
    const posts = [post("en", "a-post", "Hello")];
    const link = "- [Hello](https://henriques.tech/blog/a-post): About Hello";
    for (const pathname of ["/", "/pt-br", "/blog", "/pt-br/blog"]) {
      expect(contentOf(pathname, { ...empty, posts }), pathname).toContain(link);
    }
  });

  it("leaves out sections without items", () => {
    const content = contentOf("/");
    for (const { title } of [messages.en.selectedWork, messages.en.writing, messages.en.resources]) {
      expect(content).not.toContain(`## ${title}`);
    }
    expect(contentOf("/blog")).toBe(messages.en.writing.empty);
  });
});

describe("scripts/aeo.mjs", () => {
  let root: string;
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const read = (file: string) => readFileSync(join(root, "public", file), "utf8");
  const run = (env = {}) =>
    execFileSync(process.execPath, [join(project, "scripts/aeo.mjs")], {
      cwd: root,
      env: { ...process.env, ...env },
      stdio: "pipe",
    });
  const files = () =>
    readdirSync(join(root, "public"), { recursive: true, encoding: "utf8" })
      .filter((file) => /\.\w+$/.test(file))
      .sort();

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "ai-files-"));
    write("content/blog/en/a-post.md", source("Hello"));
    write("content/blog/en/a-draft.md", source("Secret", true));
    write("content/blog/pt-br/so-aqui.md", source("Olá"));
  });
  afterEach(() => rmSync(root, { recursive: true }));

  it("writes every file, and leaves sitemap and robots to Next.js", () => {
    run();
    expect(files()).toEqual([
      "ai-index.json",
      "blog.md",
      "blog/a-post.md",
      "docs.json",
      "index.md",
      "llms-full.txt",
      "llms.txt",
      "pt-br.md",
      "pt-br/blog.md",
      "pt-br/blog/so-aqui.md",
      "schema.json",
    ]);
  });

  it("lists each page once in llms.txt, at its real address", () => {
    run();
    const urls = [...read("llms.txt").matchAll(/^- \[.+\]\((.+)\)$/gm)].map(([, url]) => url);
    expect(urls.sort()).toEqual([
      "https://henriques.tech",
      "https://henriques.tech/blog",
      "https://henriques.tech/blog/a-post",
      "https://henriques.tech/pt-br",
      "https://henriques.tech/pt-br/blog",
      "https://henriques.tech/pt-br/blog/so-aqui",
    ]);
    expect(read("llms-full.txt")).toContain("Body of Hello");
  });

  it("leaves drafts out of every file, also with NODE_ENV=development", () => {
    run({ NODE_ENV: "development" });
    for (const file of files()) expect(read(file), file).not.toMatch(/Secret|a-draft/);
  });

  it("removes a post that has been unpublished, and keeps other files", () => {
    write("public/images/blog/cover.jpg", "");
    run();
    write("content/blog/en/a-post.md", source("Hello", true));
    run();
    expect(existsSync(join(root, "public/images/blog/cover.jpg"))).toBe(true);
    expect(files()).not.toContain("blog/a-post.md");
    for (const file of files()) expect(read(file), file).not.toContain("Hello");
  });

  it("stops the build on an invalid post", () => {
    write("content/blog/en/bad.md", "Hello");
    expect(() => run()).toThrow("content/blog/en/bad.md: ");
  });

  // Holds for any content, so publishing an item never means editing a test.
  it("shows exactly the published works and resources of the site", () => {
    run();
    // Without the link, "### [A work](…)" and "### A work" are the same item.
    const items = read("index.md").replace(/^(###|-) \[(.+?)\]\(.*?\)/gm, "$1 $2");
    const all = ["works", "resources"].flatMap((name): { title: { en: string } }[] =>
      JSON.parse(readFileSync(join(project, `content/${name}.json`), "utf8")),
    );
    const published = [...works, ...resources].map(({ title }) => title.en);
    for (const { title } of all) {
      const listed = items.includes(`\n### ${title.en}\n`) || items.includes(`\n- ${title.en} (`);
      expect(listed, title.en).toBe(published.includes(title.en));
    }
  });
});

describe("the setup", () => {
  const packageJson = JSON.parse(readFileSync(join(project, "package.json"), "utf8"));

  it("runs the script before every build", () => {
    expect(packageJson.scripts.prebuild).toBe("node scripts/aeo.mjs");
  });

  it("pins aeo.js to 0.0.16", () => {
    expect(packageJson.devDependencies["aeo.js"]).toBe("0.0.16");
  });

  it("keeps the generated files out of Git", () => {
    const generated = ["llms.txt", "llms-full.txt", "ai-index.json", "docs.json", "schema.json"]
      .concat("index.md", "pt-br.md", "blog/a-post.md", "pt-br/blog/a-post.md")
      .map((file) => `public/${file}`);
    const ignored = execFileSync("git", ["check-ignore", "--no-index", ...generated], {
      cwd: project,
      encoding: "utf8",
    });
    expect(ignored.trim().split("\n")).toEqual(generated);
  });
});
