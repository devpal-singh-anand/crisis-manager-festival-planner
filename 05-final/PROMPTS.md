# PROMPTS.md — Crisis Command (Klymb Hackathon · Problem 3: Crisis Manager)

This file records the actual prompts I used while building **Crisis Command** with a coding AI. I tried to keep them conversational — explaining my intent and reasoning, not just dumping feature lists — because the quality of what you get back depends a lot on how you ask.

## The app in one paragraph

You are the crisis manager of a 5,000-attendee college festival (50 volunteers, 10 venues, 30 activities, ₹5,00,000). Three interruptions arrive in order — the headline speaker cancels, two venues get closed by safety inspectors, and the anchor sponsor cuts funding (10% in Case A → ₹4,50,000; 30% in Case B → ₹3,50,000). You make the calls, perform interactive budget surgery on the programme, and lock a feasible plan. Every run is explained and scored against the official 100-point rubric (event completion 30 · budget efficiency 20 · resource allocation 20 · adaptability 20 · consistency 10).

## What "dynamic" means here (vs. the earlier static demo)

- **Registration system** — multiple commanders can register on the same device. Passwords are salted + SHA-256 hashed, stored entirely in the browser's **IndexedDB** (`crisis-manager-db`). No server, no server database.
- **Per-user state** — every run (case chosen, every decision, the live programme map, spend, changelog) is saved per-user in IndexedDB and survives refresh. Log out and register another user; their runs stay separate.
- **Custom crises** — build your own scenario: name, budget (₹1L–₹10L, all 30 activity costs scale proportionally), which headliner's speaker cancels, which two venues close, and the sponsor-cut depth (5%–60%). The engine prices every consequence live. Custom crises also get full control in the interruptions: you set the replacement act's price and decide the fate of every affected event (Prompt 7). Case A and Case B keep their fixed options.
- **"Surprise me"** — one click rolls a fully random crisis.
- **Rule-based Ops Advisor** — a deterministic, client-side advisor (no AI, no SDK, no API routes). It reads your live phase, spend, budget ceiling, programme map and recent decisions, and computes answers purely from the simulation engine's rules and numbers.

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

## Prompt 4 — Removing the AI advisor entirely

Mid-build the assistant had added an AI advisor route using a cloud SDK. I asked it to strip that out — I didn't want the app depending on an AI service, and honestly a rule-based advisor fits this problem better anyway since everything is deterministic math:

> Hey, one change — drop the AI advisor route entirely. No SDK, no /api calls, no AI anywhere in the app.
>
> But I like the advisor button, so don't just delete it. Replace it with something purely client-side and rule-based: when I ask "what should I cut first" or "how deep is my overspend", it should figure out the answer from the live run — my phase, my spend, my budget ceiling, my programme — using the same rules the engine already has. Deterministic logic, exact rupee figures, instant, works offline.
>
> The reason I want this: everything in this app is arithmetic, and an LLM can (and did) occasionally misstate the numbers. A rules engine literally can't, because it computes the same values the scoring uses.

## Prompt 5 — Data & fairness constraints (self-imposed)

This one I wrote to myself as a spec before tuning the numbers, so the simulation stays honest:

> The 30 baseline activity costs must sum to exactly ₹5,00,000 so Case B's budget arithmetic (the official 30% problem) stays honest: the ₹85,000 headliner is replaced by a ₹7,000 student mega-showcase (−₹78,000), two affected workshops merge (net +₹400 after ₹3,600 relocation logistics), and the recommended budget surgery cuts every nice-to-have (P3) activity — landing at ₹3,42,400 against the ₹3,50,000 ceiling, i.e. 97.8% utilization with ₹7,600 headroom and zero overspend. Venue moves cost ₹1,200 each in logistics; merges combine into the larger fee and save the smaller one net of ₹1,000. No event may run in a closed venue; the locked plan must not exceed the reduced budget ceiling. Every rupee movement must be visible in the ops log.

## Prompt 6 — Narrated tours, Google voices, Case A/B swap

The finished app had a single static intro dialog and no voice. A round of changes turned onboarding into three real, narrated tours:

> Use the browser's own Google male and female voices. Quick intro should start speaking the moment I press it. Full guided tour should first ask Case A or Case B in a popup with audio, take me to registration if I am not registered, then start the tour for that case on the real console. Configure my own case should guide me through the real panel, changing the screen and highlighting each control, not a Next-Next slideshow. The "?" button should only test voices. Make the warm-up Case A and the hard one Case B.

How it was built: `src/lib/crisis/speech.tsx` wraps `speechSynthesis` (voice picked by name match, a pitch-shifted default voice as fallback, sentence-by-sentence speech because Chrome cuts long utterances off, and the Female/Male and mute settings saved in localStorage). `spotlight.tsx` rings a real element found by a `data-tour` attribute and docks a tooltip beside it without blocking clicks. `case-tour.tsx` reads the live run phase, so it advances when the person decides. `configure-tour.tsx` opens the real Configure dialog through an event and spotlights each field.

One bug worth recording: starting the tour straight after registration needs the new user before React state has updated, so the app keeps a `userRef` that is written at the same moment as the state.

## Prompt 7 — Giving custom crises real choices (dynamic interruptions + custom-only tutorial)

After playing a custom crisis I noticed I could not choose which events were affected, and that interruptions 1 and 2 only ever offered three preset answers. I asked about it first, before asking for any change:

> I have a small question. Why can't I choose which events are affected in a custom crisis, and why are there only three options? I'm just asking, not requesting a change yet.

The answer was that it was a design choice, not a limit: each fixed option is priced exactly, which keeps the arithmetic simple, and the Programme map is display only. Interruption 3 already gave full per-event control. I then asked for the change, with one hard constraint about scope:

> Yes, make that change, and add the tutorial for it too. Only the Configure (custom) crisis should be dynamic. Case A and Case B stay hardcoded, so their tutorial must stay hardcoded as well, and the dynamic crisis should use the logic you just described.

## Prompt 8 — Add a dynamic option, but keep Case A and Case B hardcoded

Restating the same requirement from Prompt 7 on its own, since it's the core rule behind that whole build: the app shouldn't stay limited to the two fixed scenarios, but the official hardcoded cases aren't to be touched.

> wait, don't make me stick to just the hardcoded example — add a dynamic option too, the Configure one. Case A and Case B can stay exactly as they are, hardcoded.

How it was built:

- **Case A and Case B are untouched.** They keep the three fixed, hardcoded option cards and the hardcoded tour (`buildFixedSteps` in `case-tour.tsx`). Only `run.kind === "custom"` takes the new path (`isDynamicRun()` in the engine).
- **Interruption 1 (custom):** a price slider plus presets. The person sets what the replacement costs, from ₹0 to the full fee. ₹0 cancels the slot, a small price (up to 12% of the fee) becomes a student showcase, anything above is a booked replacement act. The spend changes by exactly the price minus the original fee (`phase1Dynamic`, `applyPhase1Dynamic`).
- **Interruption 2 (custom):** every homeless activity gets its own decision: Move (to an open venue the person picks, with each venue's current load shown), Merge (into any surviving event the person picks) or Cut. The same pricing as the fixed options: ₹1,200 per move, a merge saves the smaller fee minus ₹1,000 logistics, a cut saves the full cost. `evaluatePhase2Dynamic` prices it live and blocks impossible plans: an undecided event, an event that absorbs two merges, a merge into an event that is cut or merged away, or a merge into an affected event that is not moved. "Auto-fill" moves everything to the quietest open venues as a starting point.
- **Custom-only tutorial:** the Configure tour now ends by handing over to the real console. Launching the custom crisis (or Surprise me) while that tour is running starts a dynamic console tour with new steps for the price slider and lock button (interruption 1) and the decision rows, Auto-fill and lock button (interruption 2). Closing the Configure tour early does not arm it.

## Bugfixing prompt

After the tours, voices and Configure flow were built, I played the app end to end the way a new commander would and hit three rough edges. Instead of fixing them one by one, I sent them as a single prompt, with the expected behaviour for each:

### Prompt 9 — Welcome voice, "?" voice test, and resume where I left off

> Three bugs, fix them together.
>
> 1. The welcome popup never says anything on its own. I have to click the reload button on the popup to activate the voice. Make it automatic: one second after the page has loaded completely, it should start speaking.
>
> 2. The "?" button on the home screen lets me test the voices. When I click a voice it plays a sample, but I don't want to listen to the whole thing. If I press space to turn it off, or click outside to close the popup, it keeps playing until it finishes. When I close it, the audio must stop right there.
>
> 3. One main issue. When I log in and go to Case A, play halfway through, and then reload or log out or do anything and log in again, it starts from zero. I want the tour to ask me, as soon as I log in, whether I want to resume. Are you getting it? The same must work for all the cases (Case A, Case B and custom crises).

How it was fixed (`welcome-tour.tsx`, `speech.tsx`, `resume-offer.tsx`, `crisis-app.tsx`):

- **Automatic welcome narration.** The popup waits for the page to finish loading, then one second, then speaks (`speakAuto`). Browsers refuse speech on a fresh page until the first click, tap or key press, so if it is blocked the narration starts on that first interaction anywhere on the page, with no replay button needed.
- **The test-voice popup silences itself.** An outside click, Esc, the "?" button or a tap now stops the sample, and there is a Stop button inside. It only cancels audio the popup started, never a tour's voice.
- **A spoken resume prompt wherever a run used to restart from zero.** After login or register, after a reload while signed in, and when pressing Enter Case A or B with an unfinished run of that case, the app asks whether to resume (with guide, without guide) or start fresh. Only runs with at least one decision count, and finished runs never trigger it. Resuming returns the person to the same interruption with their programme map and spend intact.
- **Same change in the standalone project and `05-final`.** `04-console` has a simpler resume dialog with no voice or guide.

## Rubric → implementation map

| Rubric criterion (pts) | Where it's computed |
| --- | --- |
| Completing planned events (30) | kept ÷ 30 × 30 (merged content counts half) |
| Budget efficiency (20) | 12 within ceiling + 8 × utilization |
| Resource allocation (20) | relocations, merges, headline preserved, idle-cash penalty |
| Adaptability to interruptions (20) | quality of each interruption response + utilization |
| Consistency (10) | no homeless events, funded plan, all 3 interruptions handled |

Source: `src/lib/crisis/engine.ts` → `scoreRun()`.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 + shadcn/ui · Framer Motion · IndexedDB (client persistence) · **no AI, no SDK, no API routes — the crisis engine and advisor are 100% deterministic client-side logic**.
