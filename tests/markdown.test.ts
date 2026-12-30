import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { renderMarkdown } from "@/lib/markdown";

const parse = (html: string) => new JSDOM(html).window.document;
const render = async (markdown: string, locale: "en" | "pt-br" = "en") =>
  parse(await renderMarkdown(markdown, locale));
const block = (language: string, code: string) => `\`\`\`${language}\n${code}\n\`\`\``;

describe("Markdown (PRD §6.4)", () => {
  it("supports tables, task lists, strikethrough and bare links", async () => {
    const page = await render(
      "| A | B |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n- [ ] open\n\n~~old~~ https://example.com",
    );
    expect(page.querySelectorAll("table th, table td")).toHaveLength(4);
    expect(page.querySelectorAll('input[type="checkbox"][disabled]')).toHaveLength(2);
    expect(page.querySelectorAll("input[checked]")).toHaveLength(1);
    expect(page.querySelector("del")?.textContent).toBe("old");
    expect(page.querySelector("p a")?.getAttribute("href")).toBe("https://example.com");
  });

  it("supports images", async () => {
    const image = (await render("![A map](/images/blog/map.png)")).querySelector("img");
    expect(image?.getAttribute("src")).toBe("/images/blog/map.png");
    expect(image?.getAttribute("alt")).toBe("A map");
  });

  it.each([
    ["en", "Footnotes", "Back to reference 1"],
    ["pt-br", "Notas de rodapé", "Voltar à referência 1"],
  ] as const)("labels footnotes in %s", async (locale, title, back) => {
    const page = await render("Text[^1]\n\n[^1]: Note", locale);
    expect(page.querySelector("#footnote-label")?.textContent).toBe(title);
    expect(page.querySelector("[data-footnote-backref]")?.getAttribute("aria-label")).toBe(back);
    expect(page.querySelector(".heading")).toBeNull();
  });

  it("leaves out raw HTML", async () => {
    const html = await renderMarkdown(
      '<script>alert(1)</script>\n\n<div onclick="x()">block</div>\n\nSome <b class="x">inline</b> text <img src=x onerror=alert(1)>',
      "en",
    );
    expect(html).not.toMatch(/<(script|div|b|img)|onclick|onerror|alert/);
    expect(html).toContain("Some inline text");
  });

  it("shows HTML inside code as text", async () => {
    const page = await render(`\`<b>\`\n\n${block("html", "<script>x</script>")}`);
    expect(page.querySelector("p code")?.textContent).toBe("<b>");
    expect(page.querySelector("pre")?.textContent).toBe("<script>x</script>");
    expect(page.querySelector("script")).toBeNull();
  });
});

describe("headings", () => {
  it("have a link named after them", async () => {
    const page = await render("## Why it *fails*\n\n### Método");
    const [first, second] = page.querySelectorAll(".heading");
    expect(first.querySelector("h2")?.id).toBe("why-it-fails");
    expect(first.querySelector("h2")?.textContent).toBe("Why it fails");
    expect(first.querySelector("a")?.getAttribute("href")).toBe("#why-it-fails");
    expect(first.querySelector("a")?.getAttribute("aria-labelledby")).toBe("why-it-fails");
    expect(second.querySelector("h3")?.id).toBe("método");
  });

  it("have different ids when their text is the same, starting over in each post", async () => {
    const ids = async () =>
      [...(await render("## Same\n\n## Same")).querySelectorAll("h2")].map(({ id }) => id);
    expect(await ids()).toEqual(["same", "same-1"]);
    expect(await ids()).toEqual(["same", "same-1"]);
  });

  it("may contain links", async () => {
    const page = await render("## See [this](https://example.com)");
    expect(page.querySelector("h2 a")?.getAttribute("href")).toBe("https://example.com");
    expect(page.querySelector("h2 + a")?.getAttribute("href")).toBe("#see-this");
  });
});

describe("code", () => {
  it("is highlighted with the design tokens, which have a light and a dark value", async () => {
    const code = '// note\nconst answer = "yes";';
    const html = await renderMarkdown(block("ts", code), "en");
    const page = parse(html);
    const style = (text: string) =>
      [...page.querySelectorAll(".line span")]
        .find((span) => span.textContent?.includes(text))
        ?.getAttribute("style");

    expect(page.querySelector("pre")?.textContent).toBe(code);
    expect(page.querySelector("pre")?.getAttribute("style")).toBe(
      "background-color:var(--surface);color:var(--text)",
    );
    expect(style("note")).toBe("color:var(--muted);font-style:italic");
    expect(style("yes")).toBe("color:var(--muted)");
    expect(style("const")).toBe("color:var(--text);font-weight:bold");
    // Monochrome: no other colors.
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it("can be scrolled by keyboard", async () => {
    const page = await render(block("ts", "let a;"));
    expect(page.querySelector("pre")?.getAttribute("tabindex")).toBe("0");
  });

  it.each(["", "not-a-language"])("is plain text when its language is %j", async (language) => {
    const page = await render(block(language, "const a = 1;"));
    expect(page.querySelector("pre")?.className).toContain("shiki");
    expect(page.querySelector("pre")?.textContent).toBe("const a = 1;");
  });

  it("keeps blocks in different languages in order", async () => {
    const page = await render(
      [block("css", "a"), "middle", block("python", "b"), block("css", "c")].join("\n\n"),
    );
    expect(page.body.textContent?.replace(/\s+/g, " ").trim()).toBe("a middle b c");
  });
});
