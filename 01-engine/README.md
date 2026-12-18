# Milestone 01 — The Crisis Engine

The pure TypeScript core of the simulation. No React, no framework — just the domain logic that everything else is built on.

## What's in here

- **`types.ts`** — the domain vocabulary: events, venues, scenarios, run state, the 100-point score breakdown.
- **`data.ts`** — the baseline festival: 10 venues, 30 activities whose costs sum to **exactly ₹5,00,000**, plus the two official cases (A: 10% cut, the warm-up; B: 30% cut, the official problem) and the custom-scenario helpers. Event costs scale proportionally for custom budgets.
- **`engine.ts`** — the simulation itself:
  - `createRun` / `applyPhase1` / `applyPhase2` / `beginPhase3` / `applyPhase3` — the three interruptions, applied in strict order.
  - `phase1Options` / `phase2Options` — every option priced to the rupee (relocation ₹1,200/event, merge logistics ₹1,000, scale-down = 80% cost).
  - `recommendChoices` — the greedy budget-surgery solver: sacrifice nice-to-haves first (cheapest first for granularity), then scale down, then P2 events only as a last resort.
  - `scoreRun` — the official rubric: completed events 30 · budget efficiency 20 · resource allocation 20 · adaptability 20 · consistency 10.

## Why this milestone exists first

Every rupee in the UI is computed by this module, so the arithmetic had to be provable before any interface existed. The invariant the engine guarantees: **the locked plan can never exceed the reduced budget ceiling**, and the official Case A path lands at ₹3,42,400 against the ₹3,50,000 ceiling — 97.8% utilization, ₹7,600 headroom.

## Check it

```bash
npm install
npx tsc --noEmit
```

Pure TypeScript — no runtime dependencies at all.
