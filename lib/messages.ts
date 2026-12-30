// Like lib/content.ts, this file can be loaded by scripts, with plain Node.js.
import type { Locale } from "../i18n/routing.ts";
import en from "../messages/en.json" with { type: "json" };
import ptBr from "../messages/pt-br.json" with { type: "json" };

function flatten(value: unknown, path = ""): [key: string, text: unknown][] {
  if (typeof value !== "object" || value === null) return [[path, value]];
  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, path ? `${path}.${key}` : key),
  );
}

/** Throws unless every file has the same keys, each with a non-empty text. */
export function checkMessages(files: Record<string, unknown>) {
  const texts = Object.entries(files).map(
    ([locale, content]) => [locale, new Map(flatten(content))] as const,
  );
  const keys = new Set(texts.flatMap(([, entries]) => [...entries.keys()]));

  const problems = texts.flatMap(([locale, entries]) =>
    [...keys]
      .filter((key) => {
        const text = entries.get(key);
        return typeof text !== "string" || text.trim() === "";
      })
      .map((key) => `messages/${locale}.json: "${key}" is missing or empty`),
  );

  if (problems.length > 0) throw new Error(`Invalid messages:\n${problems.join("\n")}`);
}

export const messages = { en, "pt-br": ptBr } satisfies Record<Locale, unknown>;

// Every page loads this file while it is generated, so a problem fails the build.
checkMessages(messages);
