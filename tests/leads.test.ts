import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { z } from "zod";
import {
  agentBrief,
  agents,
  contactSchema,
  employmentTypes,
  hireSchema,
  type ContactLead,
  type HireLead,
} from "@/lib/leads";

const root = join(import.meta.dirname, "..");

const contact = { name: "Ada Lovelace", email: "ada@example.com", message: "m".repeat(20) };
const hire = { ...contact, company: "Example Ltd", role: "Senior Engineer" };

const without = (item: object, field: string) =>
  Object.fromEntries(Object.entries(item).filter(([key]) => key !== field));

/** What a schema rejected, as "field: message". */
const errors = (schema: z.ZodType, data: unknown) =>
  (schema.safeParse(data).error?.issues ?? []).map((i) => `${i.path.join(".")}: ${i.message}`);

describe.each([
  ["contact form", contactSchema, contact],
  ["hire", hireSchema, hire],
])("%s fields", (_, schema, valid) => {
  it("accepts the required fields alone", () => {
    expect(schema.parse(valid)).toEqual(valid);
  });

  it("requires each of them", () => {
    for (const field of Object.keys(valid)) {
      expect(errors(schema, without(valid, field))).toEqual([`${field}: is required`]);
      expect(errors(schema, { ...valid, [field]: 5 })).toEqual([`${field}: must be text`]);
      expect(errors(schema, { ...valid, [field]: "   " })).toHaveLength(1);
    }
  });

  it("limits the length of the name, company and message", () => {
    const limits = [
      ["name", 2, 100, "must have 2 to 100 characters"],
      ["message", 20, 4000, "must have 20 to 4000 characters"],
      ["company", 1, 100, "must have at most 100 characters"],
    ] as const;
    for (const [field, min, max, message] of limits) {
      const check = (length: number) => errors(schema, { ...valid, [field]: "x".repeat(length) });
      expect(check(min)).toEqual([]);
      expect(check(max)).toEqual([]);
      expect(check(max + 1)).toEqual([`${field}: ${message}`]);
      if (min > 1) expect(check(min - 1)).toEqual([`${field}: ${message}`]);
    }
  });

  it("trims text before measuring it", () => {
    expect(schema.parse({ ...valid, name: "  Ada  ", email: " ada@example.com " })).toEqual({
      ...valid,
      name: "Ada",
    });
    expect(errors(schema, { ...valid, message: `${"m".repeat(19)}     ` })).toHaveLength(1);
  });

  it("rejects an invalid email address", () => {
    for (const email of ["ada", "ada@", "ada@example.com\nBcc: x@example.com"]) {
      expect(errors(schema, { ...valid, email })).toEqual(["email: must be a valid email address"]);
    }
  });
});

describe("optional fields", () => {
  it.each([
    [contactSchema, contact, "company"],
    [contactSchema, contact, "interest"],
    [hireSchema, hire, "employment_type"],
    [hireSchema, hire, "location"],
    [hireSchema, hire, "salary_range"],
    [hireSchema, hire, "job_url"],
    [hireSchema, hire, "agent"],
  ])("treats empty values as not given (%#)", (schema, valid, field) => {
    for (const empty of ["", "  ", null, undefined]) {
      expect(schema.parse({ ...valid, [field]: empty })).toEqual(valid);
    }
    expect(errors(schema, { ...valid, [field]: 5 })).toHaveLength(1);
  });

  it("accepts only the listed choices", () => {
    for (const type of employmentTypes) {
      expect(contactSchema.parse({ ...contact, interest: type }).interest).toBe(type);
      expect(hireSchema.parse({ ...hire, employment_type: type }).employment_type).toBe(type);
    }
    for (const agent of agents) expect(hireSchema.parse({ ...hire, agent }).agent).toBe(agent);

    const types = "must be one of: full-time, contract, other";
    expect(errors(contactSchema, { ...contact, interest: "x" })).toEqual([`interest: ${types}`]);
    expect(errors(hireSchema, { ...hire, employment_type: "x", agent: "x" })).toEqual([
      `employment_type: ${types}`,
      "agent: must be one of: chatgpt, claude, other",
    ]);
  });

  it("accepts only https job links", () => {
    const job_url = "https://example.com/jobs/1?ref=a";
    expect(hireSchema.parse({ ...hire, job_url }).job_url).toBe(job_url);
    for (const bad of ["http://example.com", "javascript:alert(1)", "example.com", "https://"]) {
      expect(errors(hireSchema, { ...hire, job_url: bad })).toEqual([
        "job_url: must be a full https:// link",
      ]);
    }
  });

  it("keeps precise types", () => {
    expectTypeOf<ContactLead["company"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<HireLead["company"]>().toEqualTypeOf<string>();
    expectTypeOf<HireLead["agent"]>().toEqualTypeOf<"chatgpt" | "claude" | "other" | undefined>();
  });
});

describe("the agent brief", () => {
  const template: Record<string, string> = JSON.parse(agentBrief.match(/^\{$[\s\S]*?^\}$/m)![0]);

  it("is the text in PRD §6.8", () => {
    const prd = readFileSync(join(root, "PRD.md"), "utf8");
    expect(agentBrief).toBe(prd.match(/```markdown\n(# Contact Lucas[\s\S]*?)```/)?.[1]);
  });

  it("lists exactly the fields the schema validates", () => {
    expect(Object.keys(template)).toEqual(Object.keys(hireSchema.shape));
  });

  it("says required for exactly the fields the schema requires", () => {
    const required = Object.keys(template).filter((key) => template[key].startsWith("required"));
    expect(errors(hireSchema, {})).toEqual(required.map((field) => `${field}: is required`));
  });
});

it("loads nothing that only works on the server", () => {
  const load = (file: string): string[] =>
    [...readFileSync(join(root, file), "utf8").matchAll(/from "([^"]+)"/g)].flatMap(([, id]) => {
      if (id.startsWith("@/")) return load(`${id.slice(2)}.ts`);
      return id.startsWith(".") ? load(join(dirname(file), id)) : [id];
    });
  // "next" is a type-only import.
  expect(new Set(load("lib/leads.ts"))).toEqual(new Set(["zod", "next", "next-intl/routing"]));
});
