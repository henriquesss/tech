// Like lib/content.ts, this file can be loaded by scripts, with plain Node.js.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { load } from "js-yaml";
import { z } from "zod";
import { findInvalid, findTodos, publicPath, text, type Problem } from "./content.ts";
import { locales } from "./locales.ts";

const date = z.iso.date("must be a real date, written as YYYY-MM-DD");

const frontMatterSchema = z.strictObject({
  title: text,
  description: text,
  date,
  updated: date.optional(),
  tags: z.array(text).optional(),
  cover: publicPath.optional(),
  draft: z.boolean(),
});

export type Post = z.infer<typeof frontMatterSchema> & { body: string };

function fail(file: string, problems: Problem[]): never {
  const lines = problems.map(({ path, message }) =>
    path.length > 0 ? `${file}: field "${path.join(".")}": ${message}` : `${file}: ${message}`,
  );
  throw new Error(`Invalid content:\n${lines.join("\n")}`);
}

function splitFrontMatter(file: string, source: string) {
  // gray-matter would also run JavaScript front matter, which starts with "---js".
  if (!/^\uFEFF?---\r?\n/.test(source)) {
    return fail(file, [
      { path: [], message: 'must start with front matter, between two "---" lines' },
    ]);
  }
  try {
    // gray-matter's own YAML parser turns dates into Date objects, and 2026-02-30 into March 2.
    return matter(source, { engines: { yaml: (yaml: string) => load(yaml) as object } });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return fail(file, [{ path: [], message: `the front matter isn't valid YAML: ${reason}` }]);
  }
}

/** Validates one Markdown file. `file` is its path, for error messages. */
export function parsePost(file: string, source: string): Post {
  const { data, content } = splitFrontMatter(file, source);
  const result = frontMatterSchema.safeParse(data);
  const problems = [
    ...findInvalid(result.error),
    ...(data?.draft === false ? findTodos({ ...data, body: content }) : []),
  ];
  if (!result.success || problems.length > 0) return fail(file, problems);
  return { ...result.data, body: content };
}

/** Throws unless every post is valid, drafts included. `root` is the project folder. */
export function checkPosts(root: string) {
  for (const locale of locales) {
    const folder = `content/blog/${locale}`;
    for (const name of readdirSync(join(root, folder)).sort()) {
      if (!name.endsWith(".md")) continue;
      parsePost(`${folder}/${name}`, readFileSync(join(root, folder, name), "utf8"));
    }
  }
}

// The layout loads this file for every page, so a problem fails the build.
checkPosts(process.cwd());
