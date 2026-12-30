// The text of every page, for the files AI assistants read. scripts/aeo.mjs loads this
// file with plain Node.js, so its imports are relative with full file names.
import { routing, type Locale } from "../i18n/routing.ts";
import { localePath, siteUrl } from "./alternates.ts";
import type { Resource, Work } from "./content.ts";
import { calendlyUrl, email, githubUrl, linkedinUrl } from "./links.ts";
import { messages } from "./messages.ts";
import { listPosts } from "./post-list.ts";
import type { Post } from "./posts.ts";

export type AiPage = {
  pathname: string;
  title: string;
  description?: string;
  /** Markdown, without the page's title. */
  content: string;
};

/** Published items only, as lib/content.ts and `loadPosts` return them. */
export type SiteContent = { works: Work[]; resources: Resource[]; posts: Post[] };

const link = (title: string, url?: string) => (url ? `[${title}](${url})` : title);

/** Blocks of Markdown, with a blank line between them. */
const blocks = (...items: (string | undefined)[]) => items.filter(Boolean).join("\n\n");

const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");

/** Left out when it has no text, like the sections of the page. */
const section = (title: string, ...content: string[]) => {
  const text = blocks(...content);
  return text && blocks(`## ${title}`, text);
};

const postList = (locale: Locale, posts: Post[]) =>
  list(
    listPosts(locale, posts).map(
      ({ title, href, description }) => `${link(title, siteUrl + href)}: ${description}`,
    ),
  );

const workText = (work: Work, locale: Locale) =>
  blocks(
    `### ${link(work.title[locale], work.url)}`,
    work.label[locale],
    work.description[locale],
    work.tags?.join(", "),
  );

function homePage(locale: Locale, { works, resources, posts }: SiteContent): AiPage {
  const t = messages[locale];
  const { role, location, contract } = t.workWithMe;

  return {
    pathname: localePath(locale, "/"),
    title: t.site.name,
    description: t.hero.availability,
    // The same sections as on the page, in the same order.
    content: blocks(
      t.hero.lead.replace(/<\/?strong>/g, "**"),
      t.hero.background,
      section(t.selectedWork.title, ...works.map((work) => workText(work, locale))),
      section(t.writing.title, postList(locale, posts)),
      section(
        t.workWithMe.title,
        t.workWithMe.text,
        // Role and contract stay as TODO, like on the page, until D3 is decided.
        list([role, location, contract].map(({ label, value }) => `${label}: ${value}`)),
      ),
      section(
        t.resources.title,
        list(
          resources.map(({ title, label, url }) => `${link(title[locale], url)} (${label[locale]})`),
        ),
      ),
      section(
        t.contact.title,
        list([
          link(t.workWithMe.book, calendlyUrl),
          link(t.hireWithAgent.title, `${siteUrl}/AGENTS.md`),
          link("LinkedIn", linkedinUrl),
          link("GitHub", githubUrl),
          link(email, `mailto:${email}`),
        ]),
      ),
    ),
  };
}

function blogPage(locale: Locale, posts: Post[]): AiPage {
  const { site, writing } = messages[locale];
  return {
    pathname: localePath(locale, "/blog"),
    title: `${writing.title} — ${site.name}`,
    content: postList(locale, posts) || writing.empty,
  };
}

/** Every page to list in the AI files, each one once and at its real address. */
export function aiPages(content: SiteContent): AiPage[] {
  return [
    ...routing.locales.map((locale) => homePage(locale, content)),
    ...routing.locales.map((locale) => blogPage(locale, content.posts)),
    ...content.posts.map(({ locale, slug, title, description, body }) => ({
      pathname: localePath(locale, `/blog/${slug}`),
      title,
      description,
      content: body.trim(),
    })),
  ];
}
