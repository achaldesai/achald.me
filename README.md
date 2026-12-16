# achald.me

Personal portfolio and resume site for Achal Desai, with a live, breakable model of [a trading backend](https://github.com/achaldesai/algo-trade-app) and [a Go interpreter](https://github.com/achaldesai/GoInterpreter) running in the browser. Built with [Next.js](https://nextjs.org) (App Router), Tailwind v4, [shadcn/ui](https://ui.shadcn.com), and [Base UI](https://base-ui.com).

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see it.

## Content

All page content — profile, skills, experience, projects — lives in a single file: [`lib/data.ts`](./lib/data.ts). Section components under `components/sections/` just render it; edit content there rather than in the components. The same data feeds:

- `/resume`, a printable resume page
- `/resume.json`, the resume in [JSON Resume](https://jsonresume.org) format

The project sections are sourced from the GitHub repos, not the resume.

## Interactive parts

- **Trading model** — `lib/simulator.ts` is a framework-free model of the trading service's safety rules. `components/simulator/` draws it.
- **Interpreter** — the Go code compiled to WebAssembly, run in a Web Worker through `lib/interpreter-client.ts`. It downloads only when someone presses Run. To rebuild it (needs Go): `bash scripts/build-interpreter-wasm.sh`.

## Updating the resume

1. Drop the new PDF into `public/`.
2. Run `/sync-resume` in Claude Code to regenerate `profile`, `skillGroups`, and `experience` in `lib/data.ts` from it (see `.claude/commands/sync-resume.md`).
3. Review the diff (`git diff lib/data.ts`) and commit.

## Theming

Dark mode is the default (via [`next-themes`](https://github.com/pacocoursey/next-themes)); light mode is a toggle in the header.

## Deployment

Deployed on [Vercel](https://vercel.com), connected via the Vercel GitHub App scoped to this repo. Pushes to `main` deploy automatically.
