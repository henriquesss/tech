import rehypeShiki from "@shikijs/rehype";
import { createTranslator } from "next-intl";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import type { ThemeRegistration } from "shiki";
import { unified } from "unified";
import type { Locale } from "@/i18n/routing";
import { messages } from "@/lib/messages";

/**
 * Monochrome, like the site. The colors are design tokens, which hold a light
 * and a dark value, so code follows the theme without a second palette.
 */
const codeTheme: ThemeRegistration = {
  name: "henriques",
  colors: { "editor.foreground": "var(--text)", "editor.background": "var(--surface)" },
  settings: [
    { settings: { foreground: "var(--text)", background: "var(--surface)" } },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "var(--muted)", fontStyle: "italic" },
    },
    { scope: ["string"], settings: { foreground: "var(--muted)" } },
    {
      scope: ["keyword", "storage", "entity.name.tag", "markup.heading", "markup.bold"],
      settings: { foreground: "var(--text)", fontStyle: "bold" },
    },
    // Symbols such as "=" are keywords too, but bold ones only add noise.
    { scope: ["keyword.operator"], settings: { foreground: "var(--text)", fontStyle: "" } },
  ],
};

function createProcessor(locale: Locale) {
  const t = createTranslator({ locale, messages: messages[locale], namespace: "post" });

  return (
    unified()
      .use(remarkParse)
      .use(remarkGfm)
      // Leaves out raw HTML, unless allowDangerousHtml is set.
      .use(remarkRehype, {
        footnoteLabel: t("footnotes"),
        footnoteBackLabel: (index, repeat) =>
          t("backToReference", { number: `${index + 1}${repeat > 1 ? `-${repeat}` : ""}` }),
      })
      .use(rehypeSlug)
      .use(rehypeAutolinkHeadings, {
        // Next to the heading, not inside it: the heading's name stays clean and
        // headings may contain links. The link takes its own name from the heading.
        behavior: "after",
        group: { type: "element", tagName: "div", properties: { className: ["heading"] }, children: [] },
        properties: (heading) => ({ ariaLabelledBy: [String(heading.properties.id)] }),
        content: { type: "text", value: "#" },
        // The footnotes heading is only for screen readers.
        test: (element) => element.properties.id !== "footnote-label",
      })
      .use(rehypeShiki, {
        theme: codeTheme,
        langs: [],
        lazy: true, // Loads only the languages the posts use.
        defaultLanguage: "text",
        fallbackLanguage: "text",
      })
      .use(rehypeStringify)
      .freeze()
  );
}

const processors = { en: createProcessor("en"), "pt-br": createProcessor("pt-br") };

/** Turns a post's Markdown into HTML. `locale` is the language it's written in. */
export async function renderMarkdown(markdown: string, locale: Locale) {
  return String(await processors[locale].process(markdown));
}
