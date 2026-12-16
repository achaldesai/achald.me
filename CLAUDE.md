@AGENTS.md

# Project

Personal portfolio site for Achal Desai (achald.me), built with Next.js (App Router), Tailwind v4, shadcn/ui, and Base UI.

- All page content (profile, skills, experience, projects) lives in `lib/data.ts` — components under `components/sections/` just render it. Edit content there, not in the section components. It also feeds `/resume`, `/resume.json` and the JSON-LD.
- `tradingService`, `interpreter` and `otherProjects` in `lib/data.ts` are sourced from the GitHub repos, not the resume — don't overwrite them when syncing resume content. Claims there are checked against the code; links are pinned to a commit.
- `lib/simulator.ts` models the safety rules of `achaldesai/algo-trade-app`. If those rules change there, update the model and the explanations in `components/simulator/simulator.tsx`.
- `public/interpreter/` is generated: `scripts/build-interpreter-wasm.sh` compiles `achaldesai/GoInterpreter` to WebAssembly. Don't edit the output by hand.
- Design: one typeface (Anek Latin, hierarchy through its width axis), colours from `app/globals.css`. Green and red mean system state only; amber is the primary button and stop-loss orders.
- Dark mode is the default theme (`next-themes`, `components/theme-provider.tsx`); light mode is an opt-in toggle in the header (`components/theme-toggle.tsx`).
- When the resume PDF in `public/` changes, run `/sync-resume` to regenerate `profile`, `skillGroups`, and `experience` in `lib/data.ts` from it.
- Deploys via Vercel's GitHub App, connected to this repo — pushes to `main` auto-deploy.
- Do not add a `Co-Authored-By: Claude` trailer to commits in this repo — it's a public-facing portfolio and the user doesn't want AI authorship visible to recruiters.
