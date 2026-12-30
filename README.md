# henriques.tech

Personal site of Lucas Henriques, in English and Brazilian Portuguese. Built with Next.js and hosted on Vercel. Product and technical requirements are in [PRD.md](PRD.md).

## Development

Requires the Node version in `.nvmrc`.

```sh
nvm use
npm ci
npm run dev
```

| Command | Purpose |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` | Production build. First writes `llms.txt` and the other AI files to `public/` |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then `tsc --noEmit` |
| `npm test` | All tests |
| `npx vitest run tests/structure.test.tsx` | A single test file |

## Environment variables

Set these in the Vercel project settings. For local development, put them in `.env.local`, which is ignored by Git. Never commit their values.

| Variable | Purpose |
|---|---|
| `RESEND_API_KEY` | Resend API key that sends lead emails. Server only |
| `LEAD_TO_EMAIL` | Inbox that receives leads |
| `LEAD_FROM_EMAIL` | Verified sender address on `henriques.tech` |

None of them is needed to run or build the site yet. They are used by the lead endpoints.

## Deployment

The Vercel project is connected to this repository. Every push creates a deployment: `main` is production, and other branches get a preview.
