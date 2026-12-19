# Milestone 03 — The UI Shell

The app gets a face: a complete Next.js 16 (App Router) single-page app — dark "mission-control" aesthetic — with the home experience only. The live crisis console arrives in Milestone 04.

## What's in here

- **`src/app/`** — layout (Geist fonts, metadata), the single `/` route, globals.css (theme tokens + custom scrollbars).
- **`src/components/crisis/`**:
  - `welcome-tour.tsx` — the 3-step first-visit guided tour (auto-opens once; skippable; replayable from the header).
  - `auth-modal.tsx` — register/login tabs wired to the IndexedDB account layer from Milestone 02.
  - `case-picker.tsx` — Case A, Case B, **Build Your Own Crisis** (budget slider ₹1L–₹10L, headliner picker, two closed venues, cut depth 5%–60%) and the random **Surprise me** roller.
  - `bits.tsx` — animated CountUp counter, event chips, section headers.
- **`src/components/ui/`** — the shadcn/ui subset the shell uses (button, dialog, tabs, select, slider, inputs, sonner toaster).

Launching a case at this stage confirms the engine priced your scenario (it toasts the post-cut ceiling) — the console itself ships in the next milestone.

## Why the shell came before the console

The home screen is where registration, case selection and persistence all had to meet; getting that flow stable (tour → register → configure → launch) before wiring the interruption screens kept every later milestone additive rather than rework.

## Check it

```bash
npm install
npm run dev
```

Register a commander, open the custom-crisis dialog, roll a "Surprise me" — refresh and confirm your profile persists.
