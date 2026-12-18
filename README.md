# Crisis Manager — Milestone Build

The complete build of **Crisis Manager** (Klymb Vibe Code Hackathon · Problem 3: Crisis Manager), broken into five milestones. Each folder is self-contained — later milestones carry earlier ones forward — so you can see exactly how the app was layered, and run any stage on its own. Each folder also has its own `PROMPTS.md`, and the prompt log **grows milestone by milestone**.

## The problem

A 5,000-attendee college festival (50 volunteers, 10 venues, 30 activities, ₹5,00,000). Three interruptions arrive in order:

1. The headline speaker cancels.
2. Safety inspectors close two venues.
3. The anchor sponsor cuts funding — 10% in Case A (the warm-up, → ₹4,50,000), 30% in Case B (the official hard problem, → ₹3,50,000).

The app walks the user through each one with priced decisions, then hands them interactive budget surgery over the full programme, locks the plan, and scores it against the official rubric — completed events 30 · budget efficiency 20 · resource allocation 20 · adaptability 20 · consistency 10.

## The milestones

| # | Folder | What it adds | Prompts in its `PROMPTS.md` | Runs with |
| --- | --- | --- | --- | --- |
| 01 | `01-engine/` | The pure-TypeScript simulation engine: scenario data, the three interruptions (fixed priced options for Case A/B; per-event dynamic pricing for custom crises), the greedy budget-surgery solver, rubric scoring. | Scoping, hackathon rules, cost data (Prompts 1, 2, 5) | `npx tsc --noEmit` (no runtime deps) |
| 02 | `02-persistence/` | The per-user layer: IndexedDB stores for accounts and runs, salted SHA-256 local auth, per-user run isolation. | 01's, plus accounts and per-user saved runs (first part of Prompt 3) | `npx tsc --noEmit` |
| 03 | `03-ui-shell/` | The Next.js shell: guided tour, register/login modal, case picker (Case A/B + custom + random), animated home. | 02's, plus custom crises and the dark mission-control UI (rest of Prompt 3) | `npm install && npm run dev` |
| 04 | `04-console/` | The crisis console: three live interruptions (fixed priced options for Case A/B; for custom crises a replacement-price slider and a move/merge/cut decision per affected event), budget surgery with a live gauge, the ops log, the scored report, and a resume-run offer. | 03's, plus the resume bugfix prompt (Prompt 9) | `npm install && npm run dev` |
| 05 | `05-final/` | The complete app: everything above plus narrated guided tours (Google voices) and the rule-based Ops Advisor (deterministic, zero AI), a hardcoded Case A/B tour and a separate dynamic tour for custom crises, a voice-enabled resume prompt, packaged for Vercel with an npm lockfile. | The complete log: Prompts 1–8 plus the consolidated bugfix prompt (Prompt 9) | `npm install && npm run dev` — or deploy straight to Vercel |

## The invariant that carried through every milestone

The engine's arithmetic is honest at every step: relocation costs ₹1,200 per event, merges bank the smaller fee net of ₹1,000 logistics, scaling cuts 20%, and **the locked plan can never exceed the reduced budget ceiling**. Case B's recommended path — student showcase (−₹78,000) → merge & move (net +₹400) → recommended surgery (cut all P3 nice-to-haves) — lands at **₹3,42,400 against the ₹3,50,000 ceiling: 97.8% utilization, Grade A**.

## Deploying to Vercel

Only `05-final/` is the deployable app. Import this repository into Vercel (Add New → Project), then:

1. Open **Root Directory** and choose `05-final`. This step is required, because the repository root has no `package.json`.
2. Leave the framework as **Next.js** (detected automatically).
3. Deploy.

The other four folders stay in the repository as the build history and are not deployed.

## Running locally

```bash
cd 05-final
npm install
npm run dev
```

Open <http://localhost:3000>. For the engine and persistence milestones (01 and 02) there is nothing to start; run `npx tsc --noEmit` inside the folder to type-check it.

## Repository layout

```
crisis-manager-milestones/
├── LICENSE
├── README.md
├── 01-engine/
│   ├── package.json
│   ├── PROMPTS.md
│   ├── README.md
│   └── src/lib/crisis/
│       ├── data.ts
│       ├── engine.ts
│       └── types.ts
├── 02-persistence/
│   ├── package.json
│   ├── PROMPTS.md
│   ├── README.md
│   └── src/lib/crisis/
│       ├── auth.ts
│       ├── data.ts
│       ├── engine.ts
│       ├── idb.ts
│       └── types.ts
├── 03-ui-shell/
│   ├── eslint.config.mjs
│   ├── next.config.ts
│   ├── package.json
│   ├── postcss.config.mjs
│   ├── PROMPTS.md
│   ├── README.md
│   ├── tsconfig.json
│   └── src/
│       ├── app/ (globals.css, layout.tsx, page.tsx)
│       ├── components/
│       │   ├── providers.tsx
│       │   ├── crisis/ (auth-modal, bits, case-picker, crisis-app, currency-picker, welcome-tour)
│       │   └── ui/ (badge, button, dialog, input, label, select, slider, sonner, tabs, textarea)
│       └── lib/
│           ├── utils.ts
│           └── crisis/ (auth, currency, data, engine, idb, types)
├── 04-console/
│   ├── eslint.config.mjs, next.config.ts, package.json, package-lock.json, postcss.config.mjs, PROMPTS.md, README.md, tsconfig.json
│   └── src/
│       ├── app/ (globals.css, layout.tsx, page.tsx)
│       ├── components/
│       │   ├── providers.tsx
│       │   ├── crisis/ (…03's files + console-view.tsx, report-view.tsx, resume-offer.tsx)
│       │   └── ui/ (same as 03)
│       └── lib/crisis/ (same as 03)
└── 05-final/
    ├── eslint.config.mjs, next.config.ts, package.json, package-lock.json, postcss.config.mjs, PROMPTS.md, README.md, tsconfig.json
    └── src/
        ├── app/ (globals.css, layout.tsx, page.tsx)
        ├── components/
        │   ├── providers.tsx
        │   ├── crisis/ (…04's files + advisor, case-tour-picker, case-tour, configure-tour,
        │   │             currency-tour, resume-prompt, spotlight, tour-launcher)
        │   └── ui/ (same as 03/04)
        └── lib/crisis/ (…04's files + speech.tsx)
```

## AI-usage log

Every milestone folder has its own `PROMPTS.md`, and each one contains the prompts used **up to that stage**, so the log grows as the build does: `01-engine` has the scoping and rules prompts, `02-persistence` adds accounts and saved runs, `03-ui-shell` adds the custom-crisis and UI requests, `04-console` adds the resume bugfix, and `05-final/PROMPTS.md` is the full log — including the advisor change, the narrated tours, the dynamic-vs-hardcoded decision for Case A/B vs. custom crises, the single consolidated bugfix prompt (welcome voice, "?" voice test, resume).

## License

Released under the **Apache License 2.0** — see [`LICENSE`](./LICENSE).

**Project team:** Devpal Singh Charanjeet Singh Anand (Developer) · Tabban Ghani (Feedback & Direction)
