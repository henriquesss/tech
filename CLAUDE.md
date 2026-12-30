# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

`henriques.tech`, Lucas Henriques's personal site: bilingual (EN / PT-BR), single column, aimed at international recruiters and the AI agents acting for them. Next.js on Vercel, no CMS and no database. Content lives in JSON and Markdown files; publishing is a Git push to `main`.

Sources of truth, in this order:

1. **Linear**: project [henriques.tech v1](https://linear.app/henriques-tech/project/henriquestech-v1-a1e80c17a89e), team `HEN`. Each issue holds its acceptance criteria. The project description is the full PRD.
2. **`PRD.md`**: product and technical requirements. Issues cite it as `§6.3` etc.
3. **`LAYOUT.png`**: visual reference at 1280 px. Exact colors and measured sizes are in PRD §5.

`BACKLOG.md` is the original backlog draft and is not kept in sync with Linear. Don't use it to decide what to work on.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Local dev server. Drafts are visible only here |
| `npm run build` | `next build`. Must fail on invalid content or missing message keys. HEN-39 adds `prebuild`, which runs `scripts/aeo.mjs` first |
| `npm start` | Serves the production build |
| `npm run lint` | ESLint. Warnings fail too |
| `npm run typecheck` | `next typegen`, then `tsc --noEmit`, strict |
| `npm test` | All tests (Vitest, in `tests/`) |
| `npx vitest run tests/structure.test.tsx` | One test file. Add `-t "<name>"` for one test |

The package manager is npm. Don't add a second one. ESLint stays on 9 and TypeScript on 6.0 until `eslint-config-next` supports newer versions. Node version: `.nvmrc` (24); run `nvm use` first if `node -v` shows anything older.

## Architecture

- **Next.js 16.5.3, App Router, strict TypeScript, Tailwind.** Every page is generated at build time. Only `app/api/contact` and `app/api/hire` run on demand. The planned layout is in PRD §8.
- **Every page lives under `app/[locale]/`.** English has no URL prefix and Portuguese is `/pt-br`, via `next-intl`. Never add a top-level `app/page.tsx`: aeo.js would list the home page twice. Never redirect by browser language or location. Interface strings live in `messages/en.json` and `messages/pt-br.json`.
- **Content is data, validated by Zod at build time.**
  - Files: `content/works.json`, `content/resources.json`, `content/blog/{en,pt-br}/[slug].md`.
  - Invalid data fails the build with a message naming the file, item and field. So does `TODO` inside a published item.
  - `published: false` (works, resources) or `draft: true` (posts) hides an item **everywhere**: pages, sitemap, AI files.
  - Adding, removing or reordering content must never need a code change.
- **One Zod source for lead fields.** It is shared by the contact form (browser and server), `/api/contact`, `/api/hire`, the "Hire me with your agent" card and `/AGENTS.md`. The brief text is generated from that source, so these can't drift apart.
- **Lead delivery.**
  - Both endpoints call one function in `lib/` that sends through Resend.
  - Success (`201` on `/api/hire`) is returned only after Resend accepts the message. On failure, return an error with the email address and Calendly link, never a false success.
  - Escape every value and send it as text. Never fetch submitted links.
  - Logs hold status codes only, never personal data.
- **Rate limiting must be shared across instances** (Vercel Firewall rule or hosted Redis). An in-memory counter is not acceptable.
- **AI files come from `scripts/aeo.mjs`**, which runs as `prebuild` and passes every page explicitly (PRD §7.1).
  - Pin `aeo.js` to exactly `0.0.16`.
  - Do **not** use `withAeo()` in `next.config`: it breaks the Turbopack build.
  - Do **not** rely on aeo.js automatic page discovery: it lists wrong URLs.
  - Generated files are gitignored.
  - Sitemap, robots, metadata and JSON-LD are handled by Next.js, not aeo.js.
- **Styling.**
  - Design tokens are CSS variables (PRD §5.2) with light and dark values. The site is monochrome; the only color is an accessible red for form errors.
  - Motion is CSS only, 200 ms ease-out, animating only `transform`, `opacity` and colors. Respect `prefers-reduced-motion`.
  - Elements without a link get no hover effect.

## Content rules

- The works, years, client names and post titles in `LAYOUT.png` are **unconfirmed** (decisions D5 and D6 in Linear). Keep them unpublished, or marked as drafts, until Lucas confirms them.
- Text waiting on a decision stays as `TODO`. Never invent role titles, contract types, claims or Portuguese copy to get past one.
- `/AGENTS.md` is always in English.

## Working from the backlog

Each session handles **one** Linear issue from start to finish:

1. **Pick an issue.** Take the first issue in project `henriques.tech v1` in Todo or Backlog, without the `Blocked` label, and with no open "blocked by" issues. Go in milestone order (1. Foundation → 6. Launch), lowest issue number first.
2. **Skip issues that need Lucas.** Never pick:
   - issues labeled `Decision`
   - issues assigned to Lucas
   - issues that need accounts or credentials you don't have (Resend domain, Vercel env vars, the domain, the rate-limit provider)
3. **Start it.** Move the issue to In Progress. Build exactly its acceptance criteria and nothing beyond them.
4. **Check it.** Before asking for review, lint, typecheck, test and build must all pass. Add tests for the behavior you built.
5. **Get it reviewed** by the `tester` subagent (`.claude/agents/tester.md`). It verifies but never edits.
   - On FAIL, fix the problems and ask for review again.
   - After two failed rounds, add the `Blocked` label, move the issue back to Todo, comment why, and stop.
6. **Finish it.**
   - Commit with the message `HEN-<n>: <issue title>`, then push to `dev`.
   - Comment on the issue: what changed, how it was tested, and anything left open.
   - Move the issue to Done.
7. **Stuck on something only Lucas can provide?** Add the `Blocked` label, move the issue back to Todo, comment exactly what is needed, and stop. Lucas removes the label once it's resolved.

## Repository rules

- The repository is **public**. Never commit `.env*` files, API keys or tokens. Configuration goes in Vercel environment variables (`RESEND_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL`).
- **Branches:** agents work only on `dev`. Never commit to, push to or merge into `main`. At launch, Lucas merges `dev` into `main` himself.
- Never force-push or rewrite history on any branch.
- The Vercel project already exists and is connected to this repository (`lucas-henriques-projects-131d82ea/tech`). Pushes deploy automatically through Git, so never run the Vercel CLI. `main` is the production branch; pushes to `dev` create preview deployments, which is how work is checked on Vercel.
- Never attach a domain. `henriques.tech` is connected only at launch (HEN-18), and the launch itself (HEN-58) is done by Lucas.
