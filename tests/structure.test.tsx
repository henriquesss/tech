import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateStaticParams } from "@/app/[locale]/layout";

const root = join(import.meta.dirname, "..");
const read = (file: string) => readFileSync(join(root, file), "utf8");

describe("project structure", () => {
  it("keeps every page under app/[locale]/", () => {
    const pages = readdirSync(join(root, "app"), { recursive: true, encoding: "utf8" }).filter(
      (file) => /(^|\/)page\.(tsx?|jsx?|mdx?)$/.test(file),
    );

    expect(pages).toContain("[locale]/page.tsx");
    expect(pages.filter((file) => !file.startsWith("[locale]/"))).toEqual([]);
  });

  it.each([
    "components",
    "content/blog/en",
    "content/blog/pt-br",
    "lib",
    "messages",
    "public/images",
    "scripts",
  ])("has the %s folder", (folder) => {
    expect(existsSync(join(root, folder))).toBe(true);
  });

  it("generates one page per language", () => {
    expect(generateStaticParams()).toEqual([{ locale: "en" }, { locale: "pt-br" }]);
  });
});

describe("project setup", () => {
  it("pins Next.js to 16.5.3", () => {
    expect(JSON.parse(read("package.json")).dependencies.next).toBe("16.5.3");
  });

  it.each(["RESEND_API_KEY", "LEAD_TO_EMAIL", "LEAD_FROM_EMAIL"])(
    "documents %s in the README",
    (name) => {
      expect(read("README.md")).toContain(`\`${name}\``);
    },
  );
});
