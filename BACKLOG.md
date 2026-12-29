# Backlog: henriques.tech v1

Built from `PRD.md` (25 Dec 2026) and `LAYOUT.png`.

> **Now in Linear:** [henriques.tech v1](https://linear.app/henriques-tech/project/henriquestech-v1-a1e80c17a89e), issues HEN-2 to HEN-59 (D1–D6 are HEN-2 to HEN-7, #1 is HEN-8; the other numbers don't follow this file's order). Linear is the source of truth from here on; this file is not kept in sync. Estimates were left out because the team has estimates turned off.

## How it maps to Linear

| Linear | Value |
|---|---|
| Team | Henriques-tech (`HEN`) |
| Project | `henriques.tech v1` (the PRD becomes the project description) |
| Milestones | The six milestones in PRD §10 |
| Priority | PRD P0 → High · P1 → Medium · P2 → Low · decisions → Urgent |
| Labels | Existing `Feature`, plus new `Decision`, `Content`, `Infra` |
| Estimate | Points 1 / 2 / 3 / 5. Dropped if the team has estimates turned off |
| Description | Goal, PRD section, acceptance criteria as a checklist |
| Dependencies | Linear "blocked by" relations, as in the **Blocked by** column |

In the tables, task numbers (`#1`, `#2`…) are temporary. They become `HEN-…` numbers in Linear.

---

## 0. Decisions (Lucas)

None block development. All block launch (§10, launch checklist).

| # | Title | Prio | Label | Notes |
|---|---|---|---|---|
| D1 | Decide what "Work with me" says (recruiter vs consultancy) | Urgent | Decision | Default: recruiter copy in §6.5. Unblocks #15 final copy |
| D2 | Decide henrilab. position if hired, and add availability line | Urgent | Decision | Unblocks #13 final copy |
| D3 | Define target titles, seniority and contract types | Urgent | Decision | Fills `TODO` in hero, Work with me, agent brief, `llms.txt` |
| D4 | Confirm Calendly duration (15 vs 30 min) and rename link | Urgent | Decision | Button text and URL used in #15, #30, #32 |
| D5 | Confirm works, years, claims and posts from the layout are real | Urgent | Decision | Nothing from the layout is published until confirmed. Unblocks #44 |
| D6 | Confirm clients (CoHunter, Essena, Equipe MB) may be named | Urgent | Decision | Unblocks #44 |

## 1. Foundation

**Done when:** a deployed preview works in both languages and both themes.

| # | Title | Prio | Est | Label | Blocked by | Acceptance criteria |
|---|---|---|---|---|---|---|
| 1 | Set up the Next.js 16.5.3 project and Vercel previews | High | 3 | Infra | | App Router, strict TS, Tailwind, ESLint, a test runner; every page under `app/[locale]/`; Git repo; Vercel project linked with preview deploys; env vars from §8 documented |
| 2 | Add design tokens, type scale and the column layout | High | 3 | Feature | 1 | §5.2 tokens as CSS variables (light + dark) mapped in Tailwind; §5.3 type styles; 576 px column with dashed guides, 32 px padding; full width with 20 px padding and no guides under 640 px; spacing and radii from §5.4 |
| 3 | Load Mona Sans and Geist Mono | High | 1 | Feature | 1 | Both loaded with `next/font/google`, no layout shift |
| 4 | Add theme switching without flash | High | 2 | Feature | 2 | `next-themes`; follows system on first visit; choice remembered; no wrong-theme flash; toggle has a localized accessible name; icon cross-fades and rotates |
| 5 | Add EN / PT-BR routing with next-intl | High | 5 | Feature | 1 | English unprefixed, Portuguese at `/pt-br`; no redirect by browser language or location; `messages/en.json` and `messages/pt-br.json`; missing key fails the build; correct `lang`, canonical and `hreflang` on every page |
| 6 | Build shared UI components and motion rules | High | 3 | Feature | 2 | Section header (title, decorative `[X]` label hidden from screen readers, rule), card, inverse card, buttons with arrow, text link; §5.5 hover/focus effects, 200 ms ease-out, CSS only; reduced motion keeps only color changes; no hover on unlinked items |
| 7 | Build the header | High | 3 | Feature | 4, 5, 6 | Avatar (80 px, 16 px radius), `EN / PT` switch that keeps the equivalent page, theme toggle, "Say hello" scrolls to `#contact` |
| 8 | Build the footer | High | 1 | Feature | 5, 6 | Email, GitHub, LinkedIn, copyright with automatic year, privacy link |
| 9 | Add skip link, focus styles and a localized 404 page | High | 2 | Feature | 5, 6 | Skip link; visible focus in both themes; 404 for unknown URLs in the right language |
| 10 | Add Vercel Web Analytics | High | 1 | Infra | 1 | `<Analytics />` from `@vercel/analytics/next` in the root layout; Web Analytics enabled in the dashboard |

## 2. Home

**Done when:** a side-by-side check against `LAYOUT.png` at 1280 px passes, plus a mobile check.

| # | Title | Prio | Est | Label | Blocked by | Acceptance criteria |
|---|---|---|---|---|---|---|
| 11 | Add Zod schemas and loaders for works and resources | High | 3 | Feature | 1 | Schemas for `works.json` (§6.3) and `resources.json` (§6.6); invalid data, or `TODO` in a published item, fails the build naming item and field; `published: false` hides the item everywhere |
| 12 | Seed content files from the layout as unpublished drafts | High | 1 | Content | 11 | Works, resources and posts from the layout added with `published: false` / `draft: true` and `TODO` translations, pending D5 |
| 13 | Build the hero | High | 2 | Feature | 2, 5 | Greeting and two paragraphs from the layout; mono line "Based in Brazil (UTC−3) · Open to full-time international roles"; title 48/52 px, about 36/40 px under 640 px |
| 14 | Build the Selected work section | High | 5 | Feature | 6, 11 | `featured`, `image` and `compact` variants; array order is display order; two consecutive `compact` share a row from 640 px, a lone one is full width; 16:9 images with `next/image`; `url` opens in a new tab with hover effect; section hidden when nothing is published |
| 15 | Build the Work with me card | High | 2 | Feature | 6, 5 | Inverse card, title, text, three rows and button with the §6.5 copy in both languages; button opens Calendly in a new tab |
| 16 | Build the Resources section | High | 2 | Feature | 6, 11 | Rows with icon, title, mono label, optional link; same validation as works |
| 17 | Check the home page against the layout | High | 2 | Feature | 7, 8, 13–16, 23 | Side-by-side at 1280 px; mobile at 320 and 375 px; no horizontal scroll |

## 3. Blog

**Done when:** a post is published by adding one file.

| # | Title | Prio | Est | Label | Blocked by | Acceptance criteria |
|---|---|---|---|---|---|---|
| 18 | Build the Markdown pipeline | High | 5 | Feature | 1 | `gray-matter` + Zod front matter (§6.4); missing or invalid front matter fails the build naming the file; GFM, images, Shiki highlighting in both themes, linkable headings; raw HTML disabled |
| 19 | Load posts with drafts and translation fallback | High | 3 | Feature | 5, 18 | Reads `content/blog/{en,pt-br}/*.md`; newest first; drafts only in local dev; an untranslated post appears in the other list tagged `EN` or `PT` and links to its original |
| 20 | Build the blog index pages | High | 2 | Feature | 6, 19 | `/blog` and `/pt-br/blog` list every post; `DD.MM.YY` in a `<time>` element; short empty message when there are no posts |
| 21 | Build the post page | High | 3 | Feature | 18, 19 | `/blog/[slug]` and `/pt-br/blog/[slug]` generated at build time; date, optional updated date, cover and tags |
| 22 | Keep the language switch on the equivalent post | High | 1 | Feature | 7, 19 | Switching on a translated post goes to its translation; on an untranslated post it goes to the other language's blog index |
| 23 | Build the Writing section on the home page | High | 2 | Feature | 6, 19 | 3 newest posts in the layout's row style with hover effect; section hidden when there are no posts |

## 4. Contact

**Done when:** real test leads arrive from the form and from at least one AI agent.

| # | Title | Prio | Est | Label | Blocked by | Acceptance criteria |
|---|---|---|---|---|---|---|
| 24 | Define shared lead schemas and the agent brief source | High | 2 | Feature | 1 | One Zod source for form fields (§6.7) and hire fields (§6.8); the brief text is generated from the same source, so card, `/AGENTS.md` and validation cannot drift |
| 25 | Build lead delivery through Resend | High | 3 | Feature | 24, 26 | Sends to `LEAD_TO_EMAIL` from `LEAD_FROM_EMAIL`; subjects `[Form] Name, Company` and `[Agent] Role at Company`; `Reply-To` is the sender; all values escaped, text only, links never fetched; logs hold status codes only |
| 26 | Verify the Resend domain and set env vars | High | 1 | Infra | 1 | `henriques.tech` verified in Resend; `RESEND_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL` set in Vercel |
| 27 | Add shared rate limiting to both endpoints | High | 3 | Infra | 1 | 5 requests per IP per 10 minutes on `/api/contact` and `/api/hire`, shared across instances (Vercel Firewall rule or hosted Redis, not in-memory); `429` with `Retry-After` |
| 28 | Build `POST /api/contact` | High | 2 | Feature | 24, 25, 27 | Server validation, honeypot, size limit; success only after Resend accepts |
| 29 | Build `POST /api/hire` | High | 3 | Feature | 24, 25, 27 | Status table in §6.8 (`201`, `400` with field errors, `413` over 16 KB, `415`, `429`, `502` with Calendly and email); errors clear enough for an agent to retry |
| 30 | Build the Contact section | High | 2 | Feature | 6, 5 | `#contact`, label `[C]`; order: Calendly call, form, agent card, social links (LinkedIn, GitHub, email) |
| 31 | Build the contact form | High | 5 | Feature | 24, 28, 30 | Fields and rules from §6.7; browser validation; sending, success and error states in place; on error the text is kept and the email address offered; visible labels, errors linked to fields, results announced; privacy line under the button |
| 32 | Build the Hire me with your agent card | High | 2 | Feature | 24, 30 | Brief and Copy button; copy confirms success; text selectable by hand if the clipboard is blocked |
| 33 | Serve the brief at `/AGENTS.md` | High | 1 | Feature | 24 | Plain text, always English, same content as the card |
| 34 | Write and build the privacy note | High | 2 | Content | 5, 6 | `/privacy` and `/pt-br/privacy`; names Vercel, Resend and Calendly; why data is collected; how to request deletion; LGPD and GDPR in mind |
| 35 | Test leads end to end from the form and an AI agent | High | 1 | Infra | 26, 28, 29, 31, 32 | Real leads arrive in the inbox (not spam) from the form and from at least one agent, with correct subjects and Reply-To |

## 5. AI and search

**Done when:** the §7 test passes.

| # | Title | Prio | Est | Label | Blocked by | Acceptance criteria |
|---|---|---|---|---|---|---|
| 36 | Generate AI files with an aeo.js prebuild script | High | 3 | Feature | 11, 19 | `scripts/aeo.mjs` as in §7.1 with `aeo.js` pinned to `0.0.16`; pages filled from messages, works and resources; home content includes role, location, availability, works and a link to `/AGENTS.md`; generated files in `.gitignore`; do not use `withAeo()` |
| 37 | Add sitemap and robots | High | 2 | Feature | 5, 19 | `app/sitemap.ts` with language alternates; `app/robots.ts` allows search and AI crawlers, blocks `/api/` |
| 38 | Add page metadata and Open Graph images | High | 3 | Feature | 5, 21 | Title, description and OG image for every page; posts use their cover or a generated image |
| 39 | Add structured data | High | 2 | Feature | 13, 21 | `Person` on home with LinkedIn and GitHub in `sameAs`; `BlogPosting` on posts |
| 40 | Test that `llms.txt` lists every published post | High | 3 | Feature | 36 | Automated test: every published post is in `llms.txt` at a URL returning `200`; no drafts |

## 6. Launch

**Done when:** the launch checklist in §10 is complete.

| # | Title | Prio | Est | Label | Blocked by | Acceptance criteria |
|---|---|---|---|---|---|---|
| 41 | Meet performance and resilience targets | High | 3 | Feature | 17, 21 | Lighthouse mobile ≥ 95 on home and a post; LCP < 2.5 s, CLS < 0.1, INP < 200 ms; content and links readable without JS; last two versions of Chrome, Edge, Firefox, Safari, iOS, Android |
| 42 | Audit accessibility (WCAG 2.2 AA) | High | 2 | Feature | 17, 31 | Full keyboard use, visible focus in both themes, contrast, screen reader pass on form and copy button |
| 43 | Add final images and avatar | High | 1 | Content | D5 | Final avatar and work images, with rights to use them |
| 44 | Publish real content | High | 3 | Content | D1–D6, 43 | Works, resources and posts confirmed and published; no `TODO` in published content; hero and Work with me copy final |
| 45 | Review Portuguese copy | High | 1 | Content | 44 | Lucas reviews all Portuguese interface text and content |
| 46 | Connect the domain | High | 1 | Infra | 1 | `henriques.tech` on Vercel with one canonical address; `www` redirects |
| 47 | Run final launch checks | High | 1 | Infra | 35, 40, 46 | Analytics on; Calendly tested from another time zone; `npx aeo.js check https://henriques.tech` reviewed; submitted to Google Search Console and Bing Webmaster Tools |
| 48 | Set up lead and AI citation tracking | Medium | 1 | Infra | 47 | Count leads by subject prefix and Calendly bookings for the first 60 days; monthly manual check of what AI assistants say about Lucas |

## After launch (no milestone)

| # | Title | Prio | Est | Label | Notes |
|---|---|---|---|---|---|
| 49 | Add a Download CV link to the hero | Medium | 1 | Feature | P1, once Lucas provides a PDF |
| 50 | Add an RSS feed per language | Medium | 2 | Feature | P1 |
| 51 | Track custom analytics events | Low | 2 | Feature | P2: copy brief, form sent, Calendly click. Needs Vercel Pro |
| 52 | Add the aeo.js Human / AI widget | Low | 1 | Feature | P2, not in the layout |

The rest of PRD §12 (case studies, MCP server, newsletter, keyboard shortcuts) stays out of Linear for now.

---

**Total:** 6 decisions + 52 tasks · about 116 points, with 110 in milestones 1–6.
