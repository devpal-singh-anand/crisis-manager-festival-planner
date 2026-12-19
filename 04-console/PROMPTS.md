# PROMPTS.md — Milestone 04 — The Crisis Console

Prompts used up to this stage of **Crisis Command**. This milestone adds the live three-interruption console, the scored report and resume. The list grows with each milestone; `05-final/PROMPTS.md` has the complete set.

## Prompt 1 — Scoping the problem before building anything

This is the very first message I sent. I deliberately didn't ask for code here — I wanted the AI to actually understand what an organiser goes through before we started adding features:

> So, I'm working on this crisis management and festival planner project. The idea is to make something that can actually help people organise events and deal with unexpected situations.
>
> I'm not entirely sure how to structure the application yet. I don't want to start adding random features just because they sound good.
>
> First, understand the problem we're trying to solve. Think about someone organising a festival, the kind of challenges they might face, and what could go wrong during the event.
>
> Based on that, suggest a practical application structure. Explain why each feature is needed rather than just giving me a list. Also, don't introduce AI features unless there's an actual reason to use AI.

## Prompt 2 — The concrete brief for the hackathon rules

Once the structure made sense to me, I gave it the real constraints from the Klymb problem statement (5,000 attendees / 50 volunteers / 10 venues / 30 events / ₹5 lakh, the three interruptions in order, and the 100-point rubric):

> Okay, so here are the actual rules of the hackathon I'm building this for. A college festival: 5,000 attendees, 50 volunteers, 10 venues, 30 events, ₹5,00,000 budget. During the three days, three things go wrong one after another — first the headline speaker cancels, then safety inspectors close two venues, then the anchor sponsor cuts funding by 30% (so the budget drops to ₹3,50,000).
>
> I want the app to walk the user through these one at a time. Each interruption should have real options with real price tags — not vague "you handled it" screens. And the last one, the budget cut, should be hands-on: the user goes through the 30 activities and decides keep / scale down / cut for each one, with a live running total so they can see exactly where they stand.
>
> At the end, score the plan against the official rubric — completed events (30 pts), budget efficiency (20), resource allocation (20), adapting to disruptions (20), consistency (10) — and actually explain the score, don't just show a number. A chronological decision trail would help too, so every rupee moved is visible.
>
> One thing I care about: the numbers have to be honest. If someone replaces the headliner with a cheaper act, the spend should change by exactly that amount. Don't round anything off or quietly adjust a number just to make the plan look better than it really is.

## Prompt 3 — Making it dynamic and per-user (the big rebuild request)

The first working version was a static demo with hardcoded answers. This is the message where I asked for the real thing:

> The static version works, but it's basically a demo with the answers baked in. Can you rebuild it properly in Next.js?
>
> Here's what I actually want: let people register. Me, my friends, whoever — multiple users on the same app. And when I make an account, my runs and my decisions should be saved separately from everyone else's, in IndexedDB in the browser. I refresh the page, my stuff is still there. I log out and you register, you start clean and you can't see my runs.
>
> And please don't just keep the two hardcoded demo cases — make it dynamic. Someone should be able to build their own crisis: set the budget, pick which headliner cancels, choose which two venues close, decide how deep the sponsor cut goes. The engine should recompute all the costs and consequences for whatever they pick. Keep the official Case B as the default though, so it still matches the hackathon problem exactly. A "surprise me" random button would be fun too.
>
> While you're at it — make the UI actually epic? Like a dark mission-control thing. It's a crisis simulator, it should feel tense and alive, not like a form.

## Prompt 5 — Data & fairness constraints (self-imposed)

This one I wrote to myself as a spec before tuning the numbers, so the simulation stays honest:

> The 30 baseline activity costs must sum to exactly ₹5,00,000 so Case B's budget arithmetic (the official 30% problem) stays honest: the ₹85,000 headliner is replaced by a ₹7,000 student mega-showcase (−₹78,000), two affected workshops merge (net +₹400 after ₹3,600 relocation logistics), and the recommended budget surgery cuts every nice-to-have (P3) activity — landing at ₹3,42,400 against the ₹3,50,000 ceiling, i.e. 97.8% utilization with ₹7,600 headroom and zero overspend. Venue moves cost ₹1,200 each in logistics; merges combine into the larger fee and save the smaller one net of ₹1,000. No event may run in a closed venue; the locked plan must not exceed the reduced budget ceiling. Every rupee movement must be visible in the ops log.

## Bugfixing prompt

While playing the console I found one main issue. I sent it as a single prompt:

### Prompt 9 — Resume where I left off

> When I log in and go to Case A, play halfway through, and then reload or log out or do anything and log in again, it starts from zero. I want the app to ask me, as soon as I log in, whether I want to resume. Are you getting it? The same must work for all the cases (Case A, Case B and custom crises).

How it was fixed (`resume-offer.tsx`, `crisis-app.tsx`):

- **A resume dialog wherever a run used to restart from zero.** After login or register, after a reload while signed in, and when pressing Enter Case A or B with an unfinished run of that case, the app asks whether to resume or start fresh. Only runs with at least one decision count, and finished runs never trigger it.
- **Resuming returns the person to the same interruption** with the programme map and spend intact.
- **A launch before registering is remembered** and replayed right after sign-in, so the person does not press the button twice.
- **This stage has no voice or guided tours**, so the dialog is a plain one. The voice, tour and "?" fixes arrive in Milestone 05, whose `PROMPTS.md` holds the full consolidated bugfix prompt.
