// Builds and serves a copy of the site, to test llms.txt against real responses (PRD §7.2).
import { execFile, spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { siteUrl } from "@/lib/alternates";
import { loadPosts } from "@/lib/posts";

const project = join(import.meta.dirname, "..");
const env = { ...process.env, NODE_ENV: "production" as const };

// Added to the site's own posts, so the test means something while those are all drafts.
const added = [
  { file: "en/llms-test-both.md", path: "/blog/llms-test-both", draft: false },
  { file: "pt-br/llms-test-both.md", path: "/pt-br/blog/llms-test-both", draft: false },
  { file: "en/llms-test-english.md", path: "/blog/llms-test-english", draft: false },
  { file: "pt-br/llms-test-portuguese.md", path: "/pt-br/blog/llms-test-portuguese", draft: false },
  // A draft translation of a published post.
  { file: "pt-br/llms-test-english.md", path: "/pt-br/blog/llms-test-english", draft: true },
  { file: "en/llms-test-draft.md", path: "/blog/llms-test-draft", draft: true },
];

let root: string;
let server: ChildProcess | undefined;
let origin: string;
let llms: string;
/** The path of every address of this site in llms.txt. */
let listed: string[];

/** Starts the built site on a free port, and returns its address. */
function start() {
  const next = join(project, "node_modules/next/dist/bin/next");
  const child = spawn(process.execPath, [next, "start", "-p", "0"], { cwd: root, env });
  server = child;
  return new Promise<string>((resolve, reject) => {
    let output = "";
    const read = (chunk: Buffer) => {
      output += chunk;
      const address = /http:\/\/localhost:\d+/.exec(output);
      if (address && output.includes("Ready")) resolve(address[0]);
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.on("error", reject);
    child.on("exit", () => reject(new Error(`next start stopped:\n${output}`)));
  });
}

// A redirect isn't a 200, so it must not be followed.
const status = async (path: string) =>
  (await fetch(origin + path, { redirect: "manual" })).status;

beforeAll(async () => {
  // Inside the project, where the copy finds node_modules, and in a folder that Git,
  // ESLint and TypeScript ignore.
  mkdirSync(join(project, ".next"), { recursive: true });
  root = mkdtempSync(join(project, ".next/llms-test-"));
  // Without a lockfile, Next.js takes the project as its root folder, not the copy.
  const skipped = ["node_modules", "tests", "package-lock.json"];
  for (const name of readdirSync(project)) {
    if (name.startsWith(".") || skipped.includes(name)) continue;
    cpSync(join(project, name), join(root, name), { recursive: true });
  }
  // app/og reads its font from here. Linking all of node_modules makes the build hang.
  const font = "node_modules/@expo-google-fonts/mona-sans";
  cpSync(join(project, font), join(root, font), { recursive: true });
  for (const { file, draft } of added) {
    writeFileSync(
      join(root, "content/blog", file),
      `---\ntitle: "Post ${file}"\ndescription: "About it"\ndate: 2026-10-22\ndraft: ${draft}\n---\n\nText\n`,
    );
  }

  await promisify(execFile)("npm", ["run", "build"], { cwd: root, env, timeout: 240_000 });
  origin = await start();
  llms = await (await fetch(`${origin}/llms.txt`)).text();
  listed = [...llms.matchAll(/https?:\/\/[^\s)]+/g)]
    .map(([url]) => new URL(url))
    .filter((url) => url.origin === siteUrl)
    .map((url) => url.pathname);
}, 300_000);

afterAll(async () => {
  if (server && server.exitCode === null && server.signalCode === null) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }
  if (root) rmSync(root, { recursive: true, force: true });
});

describe("llms.txt on the built site", () => {
  it("lists every published post, and no drafts", () => {
    for (const { path, draft } of added) expect(listed.includes(path), path).toBe(!draft);

    // The site's own posts too, whatever they are.
    const posts = loadPosts(root, true);
    expect(posts.length).toBeGreaterThanOrEqual(added.length);
    for (const { locale, slug, draft } of posts) {
      const path = `${locale === "en" ? "" : `/${locale}`}/blog/${slug}`;
      expect(listed.includes(path), path).toBe(!draft);
    }
  });

  it("only lists addresses that return 200", async () => {
    expect(listed).toContain("/");
    for (const path of new Set(listed)) expect(await status(path), path).toBe(200);
  });

  // Also shows that the server doesn't answer 200 to everything.
  it("doesn't serve the drafts", async () => {
    for (const { path } of added.filter((post) => post.draft)) {
      expect(await status(path), path).toBe(404);
    }
  });
});
