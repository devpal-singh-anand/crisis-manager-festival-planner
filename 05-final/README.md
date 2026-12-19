# Crisis Command — Klymb Vibe Code Hackathon · Problem 3: Crisis Manager

A dynamic crisis-management simulator for a fictional college festival: **5,000 attendees · 50 volunteers · 10 venues · 30 activities · ₹5,00,000 budget**.

Three interruptions hit in sequence:

1. The headline speaker cancels.
2. Safety inspectors close two venues.
3. The anchor sponsor cuts funding — 10% in **Case A**, the warm-up (budget drops to ₹4,50,000), and 30% in **Case B**, the official hard problem (budget drops to ₹3,50,000).

You make the priced calls, perform hands-on budget surgery (keep / scale −20% / cut per activity) and lock a feasible plan — then get scored and graded against the official rubric:

| Criterion | Points |
| --- | --- |
| Completed planned events | 30 |
| Budget efficiency | 20 |
| Resource allocation | 20 |
| Adapting to disruptions | 20 |
| Consistency | 10 |

## Highlights

- **Multi-user registration** — multiple commanders register on the same device. Passwords are salted + SHA-256 hashed; accounts live entirely in the browser's **IndexedDB**. No server, no server database.
- **Per-user persistence** — every run (decisions, programme map, spend, changelog) is saved per-user in IndexedDB and survives refresh. Log out, register another user — their runs stay fully isolated.
- **Dynamic scenarios** — the two official cases ship as defaults, plus a custom-crisis builder (budget ₹1L–₹10L with proportionally scaled costs, choose the headliner, the two closed venues, the cut depth 5%–60%) and a random "Surprise me" roller.
- **Honest arithmetic** — every option is priced exactly (relocation ₹1,200/event, merges bank the smaller fee net of ₹1,000, scaling cuts 20%). Case B's recommended path lands at ₹3,42,400 vs the ₹3,50,000 ceiling (97.8% utilization).
- **Rule-based Ops Advisor** — a deterministic, client-side advisor (no AI, no SDK, no API routes) that answers questions with exact figures from your live run.
- **Narrated guided tours (Google voices)** — three tours, all spoken with the browser's built-in Female or Male voice (Chrome's Google voices where available; the choice is remembered and switchable mid-tour, with mute and replay):
  1. **Quick intro** — starts speaking the moment you press it.
  2. **Full guided tour** — a spoken popup asks Case A or Case B; if you are not registered it takes you to registration first, then launches the real case and spotlights the real console (timeline, decision cards, budget gauge, recommended cuts, lock button, final report), following your actual decisions through all three interruptions.
  3. **Configure my own case** — scrolls to the real card, opens the real Configure panel and spotlights each control in turn (name, budget, headliner, venues, sponsor cut, launch). When you launch, the tour continues on the real console for your custom crisis: you set the replacement price in interruption 1 and decide every affected activity (move, merge or cut) in interruption 2. Case A and Case B keep their fixed option cards and their own hardcoded tour.
  The **?** button in the header is only a voice tester: press Female or Male to hear it and set it as the default. No audio files and no API: it uses the Web Speech API.
- **Zero AI** — the entire simulation and scoring engine is deterministic client-side logic.

## Run it locally (npm)

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

1. Push this folder to a public GitHub repo.
2. In Vercel: **New Project → Import** the repo (framework auto-detects Next.js).
3. Deploy — no environment variables needed. `npm run build` works out of the box.

Or just: `npx vercel` from this folder.

## Tech

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 + shadcn/ui · Framer Motion · IndexedDB (client-side persistence, no backend).

`PROMPTS.md` documents every AI prompt used to build this app.
