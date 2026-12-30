// Writes llms.txt and the other AI files to public/. Runs before every build (PRD §7.1).
// aeo.js gets every page explicitly: its own page discovery lists wrong addresses, and
// its Next.js plugin breaks the build.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { postBuild } from "aeo.js/next";
import { aiPages } from "../lib/ai-pages.ts";
import { siteUrl } from "../lib/alternates.ts";
import { resources, works } from "../lib/content.ts";
import { messages } from "../lib/messages.ts";
import { loadPosts } from "../lib/posts.ts";

const outDir = "public";
const indexes = ["llms.txt", "llms-full.txt", "ai-index.json", "docs.json", "schema.json"];

// Drafts stay out, even when NODE_ENV is "development".
const pages = aiPages({ works, resources, posts: loadPosts(process.cwd(), false) });

// Files of an earlier build could show content that has been unpublished since.
// Every Markdown file in public/ is generated, and ignored by Git.
mkdirSync(outDir, { recursive: true });
const oldFiles = readdirSync(outDir, { recursive: true }).filter((file) => file.endsWith(".md"));
for (const file of [...indexes, ...oldFiles]) rmSync(join(outDir, file), { force: true });

// An empty folder, or aeo.js also lists the raw content files at wrong addresses.
const contentDir = mkdtempSync(join(tmpdir(), "aeo-"));
await postBuild({
  title: messages.en.site.name,
  description: messages.en.hero.availability,
  url: siteUrl,
  outDir,
  contentDir,
  pages,
  // Next.js serves these two.
  generators: { robotsTxt: false, sitemap: false },
});
rmSync(contentDir, { recursive: true });

// aeo.js at most logs its errors, so a missing file must fail the build here.
const markdown = pages.map(({ pathname }) => `${pathname === "/" ? "index" : pathname.slice(1)}.md`);
const missing = [...indexes, ...markdown].filter((file) => !existsSync(join(outDir, file)));
if (missing.length > 0) throw new Error(`aeo.js didn't write: ${missing.join(", ")}`);
