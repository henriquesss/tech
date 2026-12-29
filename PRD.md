# PRD: henriques.tech

Personal website of Lucas Henriques

| | |
|---|---|
| Owner | Lucas Henriques |
| Status | Draft, ready for review |
| Date | 25 December 2026 |
| Domain | `henriques.tech` |
| Hosting | Vercel |
| Visual reference | `LAYOUT.png`, in the repository root |

Priorities: **P0** is required for launch, **P1** should follow soon after, **P2** is optional.

---

## 1. Summary

A fast, bilingual, single-column personal site that helps international recruiters decide, within a minute, whether to contact Lucas. It shows selected work and writing, and offers four ways to get in touch: a form, a 15-minute call, social links, and a brief that a recruiter's AI agent can act on.

The site has no CMS and no database. Works live in a JSON file, posts are Markdown files, and publishing means pushing to Git.

## 2. Goals

**Main audience:** recruiters and hiring managers filling full-time roles at companies outside Brazil.

**Secondary audience:** AI assistants and answer engines acting for those people.

| Goal | How we will know |
|---|---|
| Recruiters make contact | Qualified leads per month, counted from lead emails (form and agent) and Calendly bookings |
| Visitors understand the fit quickly | Role, Brazil location and openness to international work are readable on the home page without opening another page |
| AI assistants describe Lucas correctly | Asked "Who is Lucas Henriques, software engineer in Brazil?", assistants with web access cite the site. Check monthly by hand |
| Content is easy to maintain | A new work or post needs only a content file change, never a code change |

No numeric lead target is set yet. Record the first 60 days as a baseline.

### Not in version 1

CMS or admin area, database, comments, newsletter, blog search, MCP server, accounts, and individual case study pages.

## 3. Decisions needed from Lucas

None of these block development. The default applies until Lucas decides.

| # | Question | Why it matters | Default |
|---|---|---|---|
| D1 | What should "Work with me" say? | The layout sells consultancy services (AI Audit, Automation Sprint, "bring us on"). The goal is a full-time job, so a recruiter may conclude Lucas is not available | Keep the design, use the recruiter copy in section 6.5 |
| D2 | What happens to henrilab. if Lucas is hired? | The hero says he leads it today. Recruiters will ask about exclusivity | Keep the hero text and add one availability line |
| D3 | Target job titles, seniority, and accepted contract types (contractor, employer of record, relocation) | Needed for the hero, the agent brief and `llms.txt` | Marked `TODO` in the copy |
| D4 | Is the Calendly event 15 or 30 minutes? | The event is titled "15 Minute Meeting", but its link ends in `/30min` | Button says 15 minutes. Confirm the duration, and ideally rename the link |
| D5 | Are the works, years, claims and posts in the layout real? | They would be published as facts and repeated by AI assistants | Nothing from the layout goes live until Lucas confirms it |
| D6 | May clients (CoHunter, Essena, Equipe Marcelo Batista) be named? | Client confidentiality | Confirm before launch |

## 4. Site map

| Page | English (default) | Portuguese |
|---|---|---|
| Home, with all sections | `/` | `/pt-br` |
| Blog index | `/blog` | `/pt-br/blog` |
| Blog post | `/blog/[slug]` | `/pt-br/blog/[slug]` |
| Privacy note | `/privacy` | `/pt-br/privacy` |
| 404 | any unknown URL | any unknown URL |

**Machine endpoints:** `POST /api/contact`, `POST /api/hire`, `/AGENTS.md`, `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, `/robots.txt`.

**Home page order:** header, hero, Selected work, Writing, Work with me, Resources, Contact, footer. Everything except Contact is in the layout. Contact is new and uses the same visual language.

## 5. Visual design

`LAYOUT.png` is the source of truth. The values below were measured from it (native width 1280 px). Colors are exact. Sizes are close estimates, so compare them against the image while building.

### 5.1 Character

Monochrome, quiet and typographic. One narrow column between two dashed vertical guides, generous white space, soft rounded cards, thin rules, and small monospace labels. There is no accent color. Photography provides the only visual richness.

### 5.2 Color

Light values come from the layout. The layout has no dark version, so the dark values are a proposal.

| Token | Use | Light | Dark (proposed) |
|---|---|---|---|
| `bg` | Page | `#ffffff` | `#0a0a0a` |
| `surface` | Filled card | `#f5f5f5` | `#171717` |
| `border` | Rules, card borders, guides | `#e5e5e5` | `#262626` |
| `text` | Headings, titles | `#0a0a0a` | `#fafafa` |
| `muted` | Body, labels, icons | `#525252` | `#a3a3a3` |
| `inverse-bg` | "Work with me" card, primary button | `#0a0a0a` | `#fafafa` |
| `inverse-text` | Text on inverse | `#ffffff` | `#0a0a0a` |
| `inverse-muted` | Secondary text on inverse | `#a3a3a3` | `#525252` |
| `inverse-border` | Rules on inverse | `#525252` | `#d4d4d4` |

All muted text pairs above have a contrast ratio of at least 7:1. Form errors are the one exception to monochrome: use an accessible red, always with a text message.

### 5.3 Type

- **Sans:** Mona Sans, identified from the letterforms and the joined "ti". Load with `next/font/google`.
- **Mono:** Geist Mono, the closest candidate found. The layout's exact mono font is unconfirmed, so replace it if Lucas knows the original.

| Style | Size / line height | Weight |
|---|---|---|
| Hero title | 48 / 52 px, slightly tight tracking | 500 |
| Hero lead | 18 / 28 px | 400 |
| Section title | 20 / 28 px | 600 |
| Card title | 16 / 24 px | 600 |
| Body | 15 / 24 px | 400 |
| Small card body | 13 / 20 px | 400 |
| Mono label | 12 / 16 px | 400 |

On screens under 640 px, the hero title drops to about 36 / 40 px.

### 5.4 Layout

- Column 576 px wide including the dashed guides, with 32 px side padding (512 px of content).
- Under 640 px, the column is full width with 20 px padding and the guides are hidden.
- About 80 px between sections and 16 px between cards.
- Card radius 24 px, padding 24 px. Inverse card radius and padding 32 px.
- Work image ratio 16:9. Avatar 80 px square with a 16 px radius.
- Section header: title on the left, mono label such as `[W]` on the right, rule underneath. Labels are decorative and hidden from screen readers.

### 5.5 Motion

| Element | Hover and keyboard focus |
|---|---|
| Work card with a link | Border darkens, card rises 2 px, image scales to 1.02 inside its frame |
| Post row | Title shifts 4 px right, arrow moves up and right by 2 px |
| Buttons | Background eases slightly, arrow moves as above |
| Text links | Underline changes from `border` to `text` |
| Theme toggle | Icon cross-fades and rotates |

- 200 ms, ease-out. Animate only `transform`, `opacity` and colors.
- Use CSS only. No animation library in version 1.
- With `prefers-reduced-motion`, remove movement and keep color changes.
- Items without a link have no hover effect, so nothing looks clickable when it isn't.

## 6. Features

### 6.1 Header and theme (P0)

Avatar, language switch (`EN / PT`), theme toggle, and a "Say hello" button that scrolls to Contact. The language switch is an addition to the layout, styled like the mono labels.

- Theme follows the system on the first visit. A manual choice is remembered.
- The page never flashes the wrong theme while loading.
- The toggle has an accessible name in the current language.

### 6.2 Hero (P0)

Uses the greeting and two paragraphs from the layout. Adds one mono line for recruiters:

> `Based in Brazil (UTC−3) · Open to full-time international roles`

A "Download CV" link is **P1**, once Lucas provides a PDF.

### 6.3 Selected work (P0)

Rendered entirely from `content/works.json`. The array order is the display order.

```json
[
  {
    "id": "henrilab",
    "variant": "featured",
    "title": { "en": "henrilab. — AI Consultancy & Studio", "pt-br": "henrilab. — Consultoria e Estúdio de IA" },
    "description": {
      "en": "Built the consultancy from solo practice into a global engineering team…",
      "pt-br": "TODO"
    },
    "label": { "en": "2024–26", "pt-br": "2024–26" },
    "tags": ["AI Audits", "Product Engineering"],
    "published": false
  },
  {
    "id": "cohunter",
    "variant": "image",
    "title": { "en": "CoHunter", "pt-br": "CoHunter" },
    "description": { "en": "End-to-end discovery, interface design…", "pt-br": "TODO" },
    "label": { "en": "Product", "pt-br": "Produto" },
    "image": {
      "src": "/images/works/cohunter.jpg",
      "alt": { "en": "TODO", "pt-br": "TODO" }
    },
    "url": "https://example.com",
    "published": false
  }
]
```

| Field | Required | Notes |
|---|---|---|
| `id` | Yes | Unique, lowercase with hyphens |
| `variant` | Yes | `featured` (grey, full width), `image` (picture on top, full width) or `compact` (half width) |
| `title`, `description`, `label` | Yes | Both languages |
| `tags` | No | Shown as pills on `featured` |
| `image` | Only for `image` | `src` plus alt text in both languages |
| `url` | No | External link, opens in a new tab. Without it the card is not clickable |
| `published` | Yes | `false` hides the item everywhere, including AI files |

**Acceptance criteria**

- Adding, removing or reordering works needs no code change.
- Two consecutive `compact` items share a row on screens of 640 px and up. A lone one takes the full width.
- Invalid data, or a published item containing `TODO`, fails the build with a message naming the item and field.
- With no published items, the section is hidden.

### 6.4 Writing and blog (P0)

Files live in `content/blog/en/[slug].md` and `content/blog/pt-br/[slug].md`. Translations of one post share the same filename.

```yaml
---
title: "Process mapping before model picking"
description: "One or two sentences for lists, search and AI files."
date: 2026-10-22
updated: 2026-11-02      # optional
tags: ["ai", "process"]  # optional
cover: /images/blog/process-mapping.jpg  # optional
draft: false
---
```

- Home shows the 3 newest posts in the layout's row style. `/blog` lists all of them.
- Dates display as `DD.MM.YY` as in the layout, with a machine-readable `<time>` element.
- Posts support GitHub-flavored Markdown, images, code highlighting in both themes, and linkable headings. Raw HTML is disabled.
- A post without a Portuguese version still appears in the Portuguese list, tagged `EN`, and links to the English page. The reverse applies to posts written only in Portuguese, tagged `PT`.
- Drafts are visible in local development only.
- Missing or invalid front matter fails the build and names the file.
- With no posts, the Writing section is hidden on the home page, and `/blog` shows a short empty message.
- An RSS feed per language is **P1**.

### 6.5 Work with me (P0)

Keeps the dark card, three rows and button. Proposed copy, pending D1:

| Element | English | Portuguese |
|---|---|---|
| Title | Looking for an engineer on your team? | Procurando um engenheiro para o seu time? |
| Text | I'm based in Brazil and open to full-time roles with international teams. | Moro no Brasil e estou aberto a vagas em tempo integral em equipes internacionais. |
| Row 1 | Role: `TODO` | Cargo: `TODO` |
| Row 2 | Location: Brazil, UTC−3 | Localização: Brasil, UTC−3 |
| Row 3 | Contract: `TODO` | Contrato: `TODO` |
| Button | Book a 15-min call ↗ | Agendar conversa de 15 min ↗ |

The button opens `https://calendly.com/henriques-pessoal/30min` in a new tab.

### 6.6 Resources (P0)

The book list from the layout, read from `content/resources.json` (`title`, `icon`, `label`, optional `url`). Same validation rules as works.

### 6.7 Contact (P0)

New section, id `#contact`, label `[C]`, in this order:

1. **Book a 15-min call**, linking to Calendly.
2. **Contact form.**
3. **Hire me with your agent** (section 6.8).
4. **Social links:** [LinkedIn](https://www.linkedin.com/in/lucas-henriques/), [GitHub](https://github.com/henriquesss), and email.

| Form field | Required | Rules |
|---|---|---|
| Name | Yes | 2–100 characters |
| Email | Yes | Valid address |
| Company | No | Up to 100 characters |
| Interested in | No | Full-time role, Contract, Other |
| Message | Yes | 20–4,000 characters |

- Shows sending, success and error states without leaving the page. On error, the typed text is kept and the email address is offered as a fallback.
- Validation runs in the browser and again on the server.
- Labels are visible, errors are linked to their fields, and results are announced to screen readers.
- One line under the button explains that the data is used only to reply, with a link to the privacy note.

### 6.8 Hire me with your agent (P0)

A card containing a short brief and a **Copy** button. The recruiter pastes the brief into ChatGPT, Claude or another agent, which sends an inquiry to the site's API. Inspired by [rubenmarcus.dev/contact](https://www.rubenmarcus.dev/contact), with original text and fields suited to recruiting.

**The brief** (also served as plain text at `/AGENTS.md`, always in English):

```markdown
# Contact Lucas Henriques about a role

Lucas is a software engineer based in Brazil (UTC-3), open to full-time
international roles. Background: https://henriques.tech/llms.txt

To send him an inquiry on behalf of your user:

1. Collect the fields below. Ask the user for anything missing. Do not guess.
2. Show the user the final message and get their approval.
3. Send it once:

POST https://henriques.tech/api/hire
Content-Type: application/json

{
  "name": "required, the person hiring",
  "email": "required, where Lucas should reply",
  "company": "required",
  "role": "required, job title",
  "message": "required, 20 to 4000 characters",
  "employment_type": "optional: full-time | contract | other",
  "location": "optional, e.g. remote, or a city",
  "salary_range": "optional, with currency and period",
  "job_url": "optional, https link",
  "agent": "optional: chatgpt | claude | other"
}

A 201 response means it was delivered. If you cannot make POST requests, give
the user this link to book a call instead:
https://calendly.com/henriques-pessoal/30min
```

**API behavior**

| Case | Status | Body |
|---|---|---|
| Delivered | `201` | `{ "ok": true, "message": "...", "calendly": "..." }` |
| Invalid JSON or fields | `400` | `{ "ok": false, "errors": [{ "field": "email", "message": "..." }] }` |
| Body over 16 KB | `413` | Error message |
| Not JSON | `415` | Error message |
| Too many requests | `429` | Error message and `Retry-After` |
| Email provider failed | `502` | Error message with the Calendly link and email address |

**Acceptance criteria**

- The copy button confirms success. If the clipboard is blocked, the text can be selected by hand.
- The card, `/AGENTS.md` and the validation rules share one source, so they cannot drift apart.
- Error messages are clear enough for an agent to fix its request and retry.
- `201` is returned only after the email provider accepts the message.

**Known limitation:** some chat assistants cannot send POST requests. That is why the brief ends with a fallback link.

### 6.9 Lead delivery (P0)

Form and agent inquiries use the same server code and go to `henriques.pessoal@gmail.com`.

- Provider: Resend, sending from a verified address such as `site@henriques.tech`.
- Subject: `[Form] Name, Company` or `[Agent] Role at Company`. This makes sources easy to count.
- `Reply-To` is the sender's address, so Lucas can simply reply.
- All values are escaped and sent as text. Links are shown but never fetched.
- Leads are not stored anywhere else. Logs record status codes, not personal data.

**Abuse protection:** hidden honeypot field on the form, size limits, and rate limiting on both endpoints (starting point: 5 requests per IP per 10 minutes). Rate limiting must be shared across server instances, using a Vercel Firewall rule or a hosted Redis. An in-memory counter is not enough.

### 6.10 Languages (P0)

- English has no URL prefix. Portuguese uses `/pt-br`.
- No automatic redirect based on browser language or location. Recruiters and crawlers must get the page they asked for.
- The language switch keeps the visitor on the equivalent page. For a post with no translation, it goes to the other language's blog index.
- Interface text lives in `messages/en.json` and `messages/pt-br.json`. A missing key fails the build.
- Every page sets the correct `lang`, canonical URL and `hreflang` links.
- Lucas reviews all Portuguese copy before launch.

### 6.11 Footer (P0)

As in the layout: email, GitHub, LinkedIn and copyright, with the year generated automatically. Adds a link to the privacy note.

### 6.12 Analytics (P0)

- Install `@vercel/analytics`, add `<Analytics />` from `@vercel/analytics/next` to the root layout, and enable Web Analytics in the Vercel dashboard.
- Page views, referrers and countries are enough for version 1.
- Custom events (copy brief, form sent, Calendly click) are **P2**, because they require a Vercel Pro or Enterprise plan.

## 7. Search and AI indexing (P0)

### 7.1 aeo.js

aeo.js generates `llms.txt`, `llms-full.txt`, `ai-index.json`, `docs.json`, `schema.json` and a Markdown copy of each page.

**Do not use the setup from its documentation.** Version 0.0.16 was tested for this PRD with Next.js 16.5.3, with these results:

| Documented setup | Result |
|---|---|
| `withAeo()` in `next.config` | `next build` stops with an error. It adds a webpack config, and Next.js 16 builds with Turbopack by default |
| `postBuild()` with automatic page discovery | Rendered pages under `[locale]` are missed. Posts are listed at wrong URLs, such as `/blog/hello.en` |

**Use this instead:** a `prebuild` script that passes every page explicitly. This version was tested with a Next.js 16.5.3 production build. It listed posts in both languages at the correct URLs, left out drafts, and the files were served correctly.

```js
// scripts/aeo.mjs
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import matter from "gray-matter";
import { postBuild } from "aeo.js/next";

const LOCALES = { en: "", "pt-br": "/pt-br" };

const posts = Object.entries(LOCALES).flatMap(([locale, prefix]) => {
  const dir = join("content/blog", locale);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => ({ slug: file.slice(0, -3), ...matter(readFileSync(join(dir, file), "utf8")) }))
    .filter(({ data }) => !data.draft)
    .map(({ slug, data, content }) => ({
      pathname: `${prefix}/blog/${slug}`,
      title: data.title,
      description: data.description,
      content,
    }));
});

// Fill these from messages/*.json, works.json and resources.json.
const pages = [
  { pathname: "/", title: "Lucas Henriques", description: "...", content: "..." },
  { pathname: "/pt-br", title: "Lucas Henriques", description: "...", content: "..." },
];

mkdirSync("public", { recursive: true });
await postBuild({
  title: "Lucas Henriques",
  description: "...",
  url: "https://henriques.tech",
  outDir: "public",
  // Empty folder on purpose. Otherwise aeo.js also lists raw files at wrong URLs.
  contentDir: mkdtempSync(join(tmpdir(), "aeo-")),
  pages: [...pages, ...posts],
  generators: { robotsTxt: false, sitemap: false },
});
```

```json
{ "scripts": { "prebuild": "node scripts/aeo.mjs", "build": "next build" } }
```

- Pin `aeo.js` to exactly `0.0.16`. It is an early release and may change without notice.
- Keep every page under `app/[locale]/`. A separate `app/page.tsx` would list the home page twice.
- Add the generated files to `.gitignore`.
- The home page content must include role, location, availability, works, and a link to `/AGENTS.md`.
- The aeo.js "Human / AI" widget is not in the layout, so it is **P2**.

### 7.2 Handled by Next.js

- `app/sitemap.ts`, with language alternates, and `app/robots.ts`, which allows search and AI crawlers and blocks `/api/`.
- Title, description, and Open Graph image for every page. Posts use their cover or a generated image.
- Structured data embedded in each page: `Person` on the home page (with LinkedIn and GitHub in `sameAs`) and `BlogPosting` on posts. The aeo.js `schema.json` is a separate file and does not replace this.

**Acceptance criterion:** an automated test confirms that `llms.txt` contains every published post at a URL returning `200`, and no drafts.

aeo.js makes content easier for AI systems to read. It does not guarantee that they will cite it.

## 8. Technical approach

| Concern | Choice | Version checked |
|---|---|---|
| Framework | Next.js, App Router, strict TypeScript | 16.5.3 |
| Languages | `next-intl` | 4.17.5 |
| Theme | `next-themes` | 0.4.6 |
| Analytics | `@vercel/analytics` | 2.0.1 |
| AI files | `aeo.js` | 0.0.16, pinned |
| Styling | Tailwind CSS with the tokens from section 5.2 as CSS variables | Latest stable |
| Validation | Zod, shared by content files, form and API | Latest stable |
| Markdown | `gray-matter`, `remark` / `rehype`, Shiki | Latest stable |
| Email | Resend | Latest stable |

Pages are generated at build time. Only the two API routes run on demand.

```text
app/
  [locale]/            home, blog, blog/[slug], privacy
  api/contact/route.ts
  api/hire/route.ts
  AGENTS.md/route.ts
  sitemap.ts
  robots.ts
components/
content/
  works.json
  resources.json
  blog/en/*.md
  blog/pt-br/*.md
lib/                   schemas, content loading, lead delivery
messages/              en.json, pt-br.json
public/images/
scripts/aeo.mjs
LAYOUT.png
PRD.md
```

| Environment variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Sends lead emails. Server only |
| `LEAD_TO_EMAIL` | `henriques.pessoal@gmail.com` |
| `LEAD_FROM_EMAIL` | Verified sender on `henriques.tech` |

## 9. Quality requirements

- **Performance:** Lighthouse mobile score of 95 or more on home and a post. LCP under 2.5 s, CLS under 0.1, INP under 200 ms.
- **Accessibility:** WCAG 2.2 AA. Everything works by keyboard, with visible focus in both themes and a skip link.
- **Browsers:** last two versions of Chrome, Edge, Firefox and Safari, including iOS and Android.
- **Responsive:** no horizontal scrolling from 320 px up.
- **Resilience:** content and links are readable without JavaScript.
- **Privacy:** no advertising trackers. The privacy note names Vercel, Resend and Calendly, explains why data is collected, and says how to request deletion, with Brazil's LGPD and the EU's GDPR in mind.

## 10. Delivery plan

| Milestone | Contents | Done when |
|---|---|---|
| 1. Foundation | Project setup, tokens, fonts, theme, languages, header, footer, analytics | Deployed preview works in both languages and themes |
| 2. Home | Hero, works, resources, work with me, hover effects | Side-by-side check against `LAYOUT.png` at 1280 px, plus a mobile check |
| 3. Blog | Markdown loading, index, post page, home list | A post is published by adding one file |
| 4. Contact | Form, agent brief, both APIs, email, abuse protection | Real test leads arrive from the form and from at least one AI agent |
| 5. AI and search | aeo.js script, metadata, structured data, sitemap | The section 7 test passes |
| 6. Launch | Real content, copy review, domain, final checks | Launch checklist complete |

### Launch checklist

- [ ] D1–D6 answered, and no `TODO` in published content
- [ ] Final avatar and work images added, with rights to use them
- [ ] Portuguese copy reviewed
- [ ] `henriques.tech` connected to Vercel, with one canonical address (`www` redirects)
- [ ] Resend domain verified, and test emails reach the inbox rather than spam
- [ ] Web Analytics enabled in Vercel
- [ ] Calendly link tested from another time zone
- [ ] `npx aeo.js check https://henriques.tech` run and reviewed
- [ ] Site submitted to Google Search Console and Bing Webmaster Tools

## 11. Risks

| Risk | Response |
|---|---|
| Consultancy message confuses recruiters | Resolve D1 and D2 before writing final copy |
| aeo.js changes or is abandoned | Version pinned and isolated in one script. The files are simple enough to generate without it |
| Spam through the public hire API | Rate limits, strict validation, size limits. Add a challenge to the form if needed |
| A lead is lost when email fails | The sender sees an error with the email address and Calendly link, never a false success |
| Agents submit without approval or invent details | The brief requires approval and forbids guessing. Lucas verifies before acting on a lead |

## 12. Ideas for later

Case study pages, MCP server for agents, newsletter, RSS, CV download in both languages, custom analytics events, and keyboard shortcuts matching the `[W]` `[B]` `[S]` `[R]` labels.
