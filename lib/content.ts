// scripts/ runs this file with plain Node.js, so its imports are relative with full
// file names, and JSON imports state their type.
import { z } from "zod";
import resourcesFile from "../content/resources.json" with { type: "json" };
import worksFile from "../content/works.json" with { type: "json" };
import { locales } from "./locales.ts";

export const text = z.string().trim().min(1, "must not be empty");
const localized = z.record(z.enum(locales), text);
/** A name that can be used in an address, such as "a-post". */
export const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "must be lowercase words joined by hyphens");
/** The address of a file in public/. */
export const publicPath = z
  .string()
  .regex(/^\/[^/]/, 'must be a path in public/, starting with "/"');
const link = z.httpUrl("must be a full http(s) link");

const workFields = {
  id: slug,
  title: localized,
  description: localized,
  label: localized,
  tags: z.array(text).optional(),
  url: link.optional(),
  published: z.boolean(),
};

const workSchema = z.discriminatedUnion("variant", [
  z.strictObject({ ...workFields, variant: z.literal("featured") }),
  z.strictObject({
    ...workFields,
    variant: z.literal("image"),
    image: z.strictObject({
      src: publicPath,
      alt: localized,
    }),
  }),
  z.strictObject({ ...workFields, variant: z.literal("compact") }),
]);

/** Every name has a drawing in components/resource-icon.tsx. */
export const resourceIcons = ["book", "compass", "type", "flask"] as const;

const resourceSchema = z.strictObject({
  title: localized,
  icon: z.enum(resourceIcons),
  label: localized,
  url: link.optional(),
  published: z.boolean(),
});

export type Work = z.infer<typeof workSchema>;
export type Resource = z.infer<typeof resourceSchema>;

export type Problem = { path: PropertyKey[]; message: string };

// The marker alone, not words that contain it, such as "TODOS" or "MÉTODO".
const todo = /(?<![\p{L}\p{M}])TODO(?!\p{Lu})/u;

export function findTodos(value: unknown, path: PropertyKey[] = []): Problem[] {
  if (typeof value === "string") {
    return todo.test(value) ? [{ path, message: "a published item can't contain TODO" }] : [];
  }
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) => findTodos(child, [...path, key]));
}

/** Lists what a schema rejected, naming each unknown field instead of its parent. */
export function findInvalid(error: z.ZodError | undefined): Problem[] {
  return (error?.issues ?? []).flatMap((issue) =>
    issue.code === "unrecognized_keys"
      ? issue.keys.map((key) => ({ path: [...issue.path, key], message: "is not allowed here" }))
      : [issue],
  );
}

function findDuplicateIds(items: unknown[]): Problem[] {
  const ids = items.map((item) => (item as { id?: unknown } | null)?.id);
  return ids.flatMap((id, index) =>
    id !== undefined && ids.indexOf(id) < index
      ? [{ path: [index, "id"], message: "is already used by another item" }]
      : [],
  );
}

/** Names an item by position and, when it has one, by its id or English title. */
function describeItem(item: unknown, index: number) {
  const { id, title } = (item ?? {}) as { id?: unknown; title?: { en?: unknown } | null };
  const name = [id, title?.en].find((value) => typeof value === "string" && value !== "");
  return `item ${index + 1}${name ? ` ("${name}")` : ""}`;
}

/** Validates every item and returns the published ones, in file order. */
function parseItems<T extends { published: boolean }>(
  file: string,
  schema: z.ZodType<T>,
  data: unknown,
): T[] {
  if (!Array.isArray(data)) throw new Error(`Invalid content:\n${file}: must be a list of items`);

  const result = z.array(schema).safeParse(data);
  const problems: Problem[] = [
    ...findInvalid(result.error),
    ...findDuplicateIds(data),
    ...data.flatMap((item, index) => (item?.published === true ? findTodos(item, [index]) : [])),
  ];

  if (!result.success || problems.length > 0) {
    const lines = problems.map(({ path: [index, ...field], message }) => {
      const where = `${file}: ${describeItem(data[Number(index)], Number(index))}`;
      return field.length > 0 ? `${where}, field "${field.join(".")}": ${message}` : `${where}: ${message}`;
    });
    throw new Error(`Invalid content:\n${lines.join("\n")}`);
  }

  return result.data.filter((item) => item.published);
}

export const parseWorks = (data: unknown) => parseItems("content/works.json", workSchema, data);

export const parseResources = (data: unknown) =>
  parseItems("content/resources.json", resourceSchema, data);

// Only published items leave this file, so pages, sitemap and AI files can't show the others.
// The layout loads it for every page, so a problem fails the build.
export const works = parseWorks(worksFile);
export const resources = parseResources(resourcesFile);
