// The one source for lead fields: the contact form, both endpoints, the agent card and
// /AGENTS.md. Browsers load this file too, so it must not import server-only code.
import { z } from "zod";
import { siteUrl } from "@/lib/alternates";
import { calendlyUrl } from "@/lib/links";

/** Values of "Interested in" on the form and of "employment_type" in the brief. */
export const employmentTypes = ["full-time", "contract", "other"] as const;
export const agents = ["chatgpt", "claude", "other"] as const;

const messageLength = { min: 20, max: 4000 };

const text = z
  .string({ error: ({ input }) => (input === undefined ? "is required" : "must be text") })
  .trim();
const filled = text.min(1, "must not be empty");
const between = ({ min, max }: { min: number; max: number }) => {
  const message = `must have ${min} to ${max} characters`;
  return text.min(min, message).max(max, message);
};
const oneOf = <const T extends readonly string[]>(values: T) =>
  z.enum(values, `must be one of: ${values.join(", ")}`);

/** Empty inputs of a form, and the nulls and empty texts agents send, count as not given. */
const optional = <T extends z.ZodType>(schema: T) =>
  z
    .preprocess(
      (value) =>
        value === null || (typeof value === "string" && value.trim() === "") ? undefined : value,
      schema.optional(),
    )
    .optional();

const name = between({ min: 2, max: 100 });
const email = text.pipe(z.email("must be a valid email address"));
const company = text.max(100, "must have at most 100 characters");
const message = between(messageLength);
const httpsUrl = z.url({ protocol: /^https$/, hostname: z.regexes.domain });
// One check, so a link that is wrong in two ways gives one error.
const httpsLink = text.refine(
  (value) => httpsUrl.safeParse(value).success,
  "must be a full https:// link",
);

export const contactSchema = z.object({
  name,
  email,
  company: optional(company),
  interest: optional(oneOf(employmentTypes)),
  message,
});

// Each hire field pairs its rule with the line the brief shows for it, and the helper that
// makes a field required or optional writes that word in the line.
const requiredField = <T extends z.ZodType>(schema: T, note?: string) => ({
  schema,
  brief: note ? `required, ${note}` : "required",
});
const optionalField = <T extends z.ZodType>(schema: T, note: string) => ({
  schema: optional(schema),
  brief: `optional, ${note}`,
});
const optionalChoice = <const T extends readonly string[]>(values: T) => ({
  schema: optional(oneOf(values)),
  brief: `optional: ${values.join(" | ")}`,
});

const hireFields = {
  name: requiredField(name, "the person hiring"),
  email: requiredField(email, "where Lucas should reply"),
  company: requiredField(company.min(1, "must not be empty")),
  role: requiredField(filled, "job title"),
  message: requiredField(message, `${messageLength.min} to ${messageLength.max} characters`),
  employment_type: optionalChoice(employmentTypes),
  location: optionalField(filled, "e.g. remote, or a city"),
  salary_range: optionalField(filled, "with currency and period"),
  job_url: optionalField(httpsLink, "https link"),
  agent: optionalChoice(agents),
};

type HireFields = typeof hireFields;

const mapFields = <T>(pick: (field: HireFields[keyof HireFields]) => T) =>
  Object.fromEntries(Object.entries(hireFields).map(([key, field]) => [key, pick(field)]));

export const hireSchema = z.object(
  mapFields((field) => field.schema) as { [K in keyof HireFields]: HireFields[K]["schema"] },
);

export type ContactLead = z.infer<typeof contactSchema>;
export type HireLead = z.infer<typeof hireSchema>;

/** The text of the "Hire me with your agent" card and of /AGENTS.md. Always in English. */
export const agentBrief = `# Contact Lucas Henriques about a role

Lucas is a software engineer based in Brazil (UTC-3), open to full-time
international roles. Background: ${siteUrl}/llms.txt

To send him an inquiry on behalf of your user:

1. Collect the fields below. Ask the user for anything missing. Do not guess.
2. Show the user the final message and get their approval.
3. Send it once:

POST ${siteUrl}/api/hire
Content-Type: application/json

${JSON.stringify(mapFields((field) => field.brief), null, 2)}

A 201 response means it was delivered. If you cannot make POST requests, give
the user this link to book a call instead:
${calendlyUrl}
`;
