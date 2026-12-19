# Milestone 04 — The Crisis Console

The heart of the app: the three interruptions, live, in order — and the final scored report.

## What's in here

Everything from Milestones 01–03, plus:

- **`console-view.tsx`** — the command centre:
  - **Interruption 1** — headline speaker cancels: book a replacement (55% of the fee), promote a student mega-showcase (8%), or cancel outright. Every option shows its exact rupee delta.
  - **Interruption 2** — two venues sealed: redistribute everything (₹1,200/event logistics), merge & move, or trim the nice-to-haves.
  - **Interruption 3** — sponsor cut: the ceiling drops and you perform **interactive budget surgery** — keep / scale −20% / cut per activity, with a live spend gauge, an overspend warning, and an "Apply recommended cuts" button powered by the engine's greedy solver.
  - Programme map (30 activities, live statuses), phase timeline, and the ops log — a chronological trail where every rupee movement is visible.
- **`report-view.tsx`** — the locked plan's rubric report: per-criterion bars and notes, total /100 with a letter grade, "Export plan JSON" for the full decision trail.

Every decision persists instantly to that user's IndexedDB run — refresh mid-crisis and you resume exactly where you were.

## Check it

```bash
npm install
npm run dev
```

Launch Case B → showcase → merge & move → Apply recommended cuts → Lock the plan. You should land at **₹3,42,400 against the ₹3,50,000 ceiling (97.8% utilization), Grade A**.
