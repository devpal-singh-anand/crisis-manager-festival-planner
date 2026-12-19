// Crisis Manager — simulation engine
// Handles the three interruptions in sequence and scores the final plan
// against the official judging rubric (100 pts).

import type {
  CrisisRun, CrisisParams, FestEvent, Scenario, ScoreBreakdown, CaseKind,
} from "./types";
import { buildScenario, formatINR } from "./data";

const MOVE_COST = 1200; // logistics cost per relocated event
const MERGE_LOGISTICS = 1000;
const SCALE_FACTOR = 0.8; // "scale down" = 80% of cost

export interface CrisisOption {
  id: string;
  label: string;
  detail: string;
  delta: number; // net spend change if chosen
  impact: string; // short morale/resource note
  tone: "bold" | "safe" | "cheap";
}

export function createRun(
  userId: string,
  kind: CaseKind,
  name: string,
  params: CrisisParams,
  budget: number,
  festivalName?: string,
): CrisisRun {
  const scenario = buildScenario(budget, festivalName);
  // snapshot: which venues are closed is known up-front (locked at crisis 2)
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    userId,
    name,
    kind,
    createdAt: now,
    updatedAt: now,
    scenario,
    params,
    state: {
      phase: 1,
      budgetOriginal: budget,
      budgetCurrent: budget,
      spend: budget,
      decisions: [],
      changelog: [
        {
          title: "Baseline locked",
          detail: `${scenario.festivalName}: 30 activities across 10 venues, full budget ${formatINR(budget)} allocated.`,
          delta: 0,
          ts: now,
        },
      ],
    },
  };
}

/* ---------- Phase 1: headline speaker cancels ---------- */

export function phase1Options(run: CrisisRun): CrisisOption[] {
  const h = run.scenario.events.find((e) => e.id === run.params.headlineId)!;
  const c = h.baseCost;
  return [
    {
      id: "replace",
      label: "Book a replacement artist",
      detail: `A popular indie act is available at ${formatINR(Math.round(c * 0.55 / 500) * 500)} (55% of the original fee). The headline slot survives with solid star power.`,
      delta: Math.round(c * 0.55 / 500) * 500 - c,
      impact: "Morale stays high · crowd satisfied",
      tone: "bold",
    },
    {
      id: "showcase",
      label: "Student mega-showcase",
      detail: `Promote the campus's own talent into the prime slot. Costs only ${formatINR(Math.round(c * 0.08 / 500) * 500)}. Community narrative: "our students are the stars."`,
      delta: Math.round(c * 0.08 / 500) * 500 - c,
      impact: "Cheap · community hero story",
      tone: "cheap",
    },
    {
      id: "cancel",
      label: "Cancel the slot entirely",
      detail: `Drop the headline act and let the EDM night absorb the audience. Saves the full ${formatINR(c)}.`,
      delta: -c,
      impact: "Morale drop · ticket buzz fades",
      tone: "safe",
    },
  ];
}

export function applyPhase1(run: CrisisRun, optionId: string): CrisisRun {
  const h = run.scenario.events.find((e) => e.id === run.params.headlineId)!;
  const opt = phase1Options(run).find((o) => o.id === optionId)!;
  const c = h.baseCost;

  if (optionId === "replace") {
    h.cost = Math.round(c * 0.55 / 500) * 500;
    h.name = h.name.replace("Celebrity", "Indie Artist");
    h.note = `Replacement booked at ${formatINR(h.cost)}`;
  } else if (optionId === "showcase") {
    h.cost = Math.round(c * 0.08 / 500) * 500;
    h.name = "Student Mega-Showcase";
    h.note = `Student showcase at ${formatINR(h.cost)}`;
  } else {
    h.cost = 0;
    h.status = "cut";
    h.note = "Headline slot cancelled";
  }

  run.state.spend += opt.delta;
  run.state.decisions.push({ crisis: 1, option: optionId, label: opt.label });
  run.state.changelog.push({
    title: "INTERRUPTION 1 — Headline speaker cancels",
    detail: `Decision: ${opt.label}. ${opt.detail}`,
    delta: opt.delta,
    ts: new Date().toISOString(),
  });
  run.state.phase = 2;
  run.updatedAt = new Date().toISOString();
  return run;
}

/* ---------- Phase 2: two venues close ---------- */

export function eventsInClosedVenues(run: CrisisRun): FestEvent[] {
  return run.scenario.events.filter(
    (e) =>
      run.params.closedVenueIds.includes(e.venue) && e.status !== "cut" && e.status !== "merged",
  );
}

export function phase2Options(run: CrisisRun): CrisisOption[] {
  const affected = eventsInClosedVenues(run);
  const n = affected.length;
  const cheapestTwo = [...affected].sort((a, b) => a.cost - b.cost).slice(0, 2);
  const mergeSave = cheapestTwo.length === 2 ? Math.min(cheapestTwo[0].cost, cheapestTwo[1].cost) - MERGE_LOGISTICS : 0;
  const trimEvents = affected.filter((e) => e.priority === 3);
  const trimSave = trimEvents.reduce((s, e) => s + e.cost, 0);

  return [
    {
      id: "redistribute",
      label: "Redistribute everything",
      detail: `Move all ${n} affected events into surviving venues. Logistics fee ${formatINR(n * MOVE_COST)}. Nothing is cancelled.`,
      delta: n * MOVE_COST,
      impact: "Zero content loss · capacity strain",
      tone: "bold",
    },
    {
      id: "merge",
      label: "Merge & move",
      detail: `Fold "${cheapestTwo[0]?.name ?? "—"}" and "${cheapestTwo[1]?.name ?? "—"}" into one combined session (saves the smaller fee of ${formatINR(cheapestTwo.length === 2 ? Math.min(cheapestTwo[0].cost, cheapestTwo[1].cost) : 0)}), pay ${formatINR((n - (cheapestTwo.length === 2 ? 2 : 0)) * MOVE_COST)} relocation logistics — all other affected events stay alive.`,
      delta: mergeSave - (n - (cheapestTwo.length === 2 ? 2 : 0)) * MOVE_COST,
      impact: "1 slot lost · clever consolidation",
      tone: "safe",
    },
    {
      id: "trim",
      label: "Trim & move",
      detail: `Cut ${trimEvents.length} nice-to-have (P3) events from the closed venues (saves ${formatINR(trimSave)}) and relocate the rest for ${formatINR((n - trimEvents.length) * MOVE_COST)}.`,
      delta: (n - trimEvents.length) * MOVE_COST - trimSave,
      impact: `${trimEvents.length} events lost · lean plan`,
      tone: "cheap",
    },
  ];
}

export function applyPhase2(run: CrisisRun, optionId: string): CrisisRun {
  const opt = phase2Options(run).find((o) => o.id === optionId)!;
  const affected = eventsInClosedVenues(run);
  const openVenues = run.scenario.venues.filter((v) => !run.params.closedVenueIds.includes(v.id));

  const moveToOpenVenue = (e: FestEvent) => {
    // pick open venue with fewest events (load balancing)
    const counts = new Map<string, number>();
    for (const ev of run.scenario.events) {
      if (ev.status !== "cut" && ev.status !== "merged")
        counts.set(ev.venue, (counts.get(ev.venue) ?? 0) + 1);
    }
    let best = openVenues[0];
    let bestCount = Infinity;
    for (const v of openVenues) {
      const c = counts.get(v.id) ?? 0;
      if (c < bestCount) { best = v; bestCount = c; }
    }
    e.venue = best.id;
    e.status = "moved";
    e.note = `Relocated to ${best.name}`;
  };

  if (optionId === "redistribute") {
    affected.forEach(moveToOpenVenue);
  } else if (optionId === "merge") {
    const cheapestTwo = [...affected].sort((a, b) => a.cost - b.cost).slice(0, 2);
    if (cheapestTwo.length === 2) {
      const [keep, drop] = cheapestTwo;
      keep.name = `${keep.name} + ${drop.name}`;
      keep.note = `Merged with ${drop.id}; session combo`;
      keep.cost = Math.max(keep.cost, drop.cost);
      drop.status = "merged";
      drop.cost = 0;
      drop.note = `Content merged into ${keep.id}`;
    }
    affected
      .filter((e) => e.status === "active")
      .forEach(moveToOpenVenue);
  } else if (optionId === "trim") {
    affected
      .filter((e) => e.priority === 3)
      .forEach((e) => {
        e.status = "cut";
        e.cost = 0;
        e.note = "Cut in venue crisis";
      });
    affected
      .filter((e) => e.status === "active")
      .forEach(moveToOpenVenue);
  }

  run.state.spend += opt.delta;
  run.state.decisions.push({ crisis: 2, option: optionId, label: opt.label });
  run.state.changelog.push({
    title: "INTERRUPTION 2 — Two venues closed",
    detail: `Decision: ${opt.label}. ${opt.detail}`,
    delta: opt.delta,
    ts: new Date().toISOString(),
  });
  run.state.phase = 3;
  // apply sponsor cut NOW (crisis 3 intro): reduce budget
  run.updatedAt = new Date().toISOString();
  return run;
}

/* ---------- Dynamic crisis handling (custom cases only) ----------
 * Case A and Case B keep the three fixed options above, untouched. A custom crisis lets the person decide
 * the replacement act's price (interruption 1) and what happens to EVERY affected event (interruption 2).
 * Pricing rules are the same as the fixed options: relocation 1,200 per event, a merge saves the smaller
 * fee minus 1,000 of logistics, a cut saves the full cost.
 */

export const isDynamicRun = (run: CrisisRun): boolean => run.kind === "custom";

const round500 = (n: number) => Math.round(n / 500) * 500;

export interface Phase1Choice {
  optionId: "replace" | "showcase" | "cancel";
  label: string;
  cost: number; // what the slot costs after the decision
  delta: number; // spend change
}

/** What a chosen price means: 0 cancels, a small price is a student showcase, anything more is a booked act. */
export function phase1Dynamic(run: CrisisRun, replacementCost: number): Phase1Choice {
  const h = run.scenario.events.find((e) => e.id === run.params.headlineId)!;
  const base = h.baseCost;
  const cost = Math.max(0, Math.min(base, round500(replacementCost)));
  const optionId = cost === 0 ? "cancel" : cost <= round500(base * 0.12) ? "showcase" : "replace";
  const label =
    optionId === "cancel"
      ? "Cancel the slot entirely"
      : optionId === "showcase"
        ? `Student showcase at ${formatINR(cost)}`
        : `Replacement act at ${formatINR(cost)}`;
  return { optionId, label, cost, delta: cost - base };
}

export function applyPhase1Dynamic(run: CrisisRun, replacementCost: number): CrisisRun {
  const h = run.scenario.events.find((e) => e.id === run.params.headlineId)!;
  const choice = phase1Dynamic(run, replacementCost);
  if (choice.optionId === "cancel") {
    h.cost = 0;
    h.status = "cut";
    h.note = "Headline slot cancelled";
  } else if (choice.optionId === "showcase") {
    h.cost = choice.cost;
    h.name = "Student Mega-Showcase";
    h.note = `Student showcase at ${formatINR(h.cost)}`;
  } else {
    h.cost = choice.cost;
    h.name = h.name.includes("Celebrity") ? h.name.replace("Celebrity", "Indie Artist") : `Stand-in: ${h.name}`;
    h.note = `Replacement booked at ${formatINR(h.cost)}`;
  }
  run.state.spend += choice.delta;
  run.state.decisions.push({ crisis: 1, option: choice.optionId, label: choice.label });
  run.state.changelog.push({
    title: "INTERRUPTION 1 — Headline speaker cancels",
    detail: `Decision: ${choice.label}. The slot was worth ${formatINR(h.baseCost)}.`,
    delta: choice.delta,
    ts: new Date().toISOString(),
  });
  run.state.phase = 2;
  run.updatedAt = new Date().toISOString();
  return run;
}

export type Phase2Decision =
  | { type: "move"; venueId: string }
  | { type: "merge"; targetId: string }
  | { type: "cut" };

export type Phase2Decisions = Record<string, Phase2Decision | undefined>;

export function openVenuesOf(run: CrisisRun) {
  return run.scenario.venues.filter((v) => !run.params.closedVenueIds.includes(v.id));
}

/** Surviving events per venue, so the person can see which venues are already busy. */
export function venueLoads(run: CrisisRun): Record<string, number> {
  const loads: Record<string, number> = {};
  for (const e of run.scenario.events) {
    if (e.status !== "cut" && e.status !== "merged") loads[e.venue] = (loads[e.venue] ?? 0) + 1;
  }
  return loads;
}

/** Events an affected event may be folded into: any surviving event other than itself. */
export function mergeCandidates(run: CrisisRun, eventId: string): FestEvent[] {
  return run.scenario.events.filter((e) => e.id !== eventId && e.status !== "cut" && e.status !== "merged");
}

/** One-click starting point: every affected event moves to the least busy open venue. */
export function autoFillPhase2(run: CrisisRun): Phase2Decisions {
  const loads = { ...venueLoads(run) };
  const open = openVenuesOf(run);
  const out: Phase2Decisions = {};
  for (const e of eventsInClosedVenues(run)) {
    const best = [...open].sort((a, b) => (loads[a.id] ?? 0) - (loads[b.id] ?? 0))[0];
    loads[best.id] = (loads[best.id] ?? 0) + 1;
    out[e.id] = { type: "move", venueId: best.id };
  }
  return out;
}

export interface Phase2Evaluation {
  delta: number;
  errors: string[];
  moved: number;
  merged: number;
  cut: number;
  perEvent: Record<string, number>; // spend change caused by each affected event's decision
}

export function evaluatePhase2Dynamic(run: CrisisRun, decisions: Phase2Decisions): Phase2Evaluation {
  const affected = eventsInClosedVenues(run);
  const open = openVenuesOf(run);
  const errors: string[] = [];
  const perEvent: Record<string, number> = {};
  let delta = 0;
  let moved = 0;
  let merged = 0;
  let cut = 0;
  const targets = new Set<string>();
  const sources = new Set<string>();

  for (const e of affected) {
    const d = decisions[e.id];
    if (!d) {
      errors.push(`${e.id} · ${e.name} still needs a decision.`);
      continue;
    }
    if (d.type === "move") {
      if (!open.some((v) => v.id === d.venueId)) {
        errors.push(`${e.id} · pick an open venue to move to.`);
        continue;
      }
      perEvent[e.id] = MOVE_COST;
      moved++;
    } else if (d.type === "cut") {
      perEvent[e.id] = -e.cost;
      cut++;
    } else {
      const t = run.scenario.events.find((x) => x.id === d.targetId);
      if (!t || t.id === e.id || t.status === "cut" || t.status === "merged") {
        errors.push(`${e.id} · pick a surviving event to merge into.`);
        continue;
      }
      if (targets.has(t.id)) {
        errors.push(`${t.id} can only absorb one merge.`);
        continue;
      }
      targets.add(t.id);
      sources.add(e.id);
      perEvent[e.id] = -Math.min(e.cost, t.cost) + MERGE_LOGISTICS;
      merged++;
    }
    delta += perEvent[e.id];
  }
  for (const t of targets) {
    if (sources.has(t)) errors.push(`${t} is being merged away, so it cannot absorb another event.`);
    const dt = decisions[t];
    if (dt && dt.type !== "move") errors.push(`${t} is also affected: it must be moved to absorb a merge.`);
  }
  return { delta, errors, moved, merged, cut, perEvent };
}

export function applyPhase2Dynamic(run: CrisisRun, decisions: Phase2Decisions): CrisisRun {
  const ev = evaluatePhase2Dynamic(run, decisions);
  if (ev.errors.length) throw new Error(ev.errors[0]);
  const affected = eventsInClosedVenues(run);
  const lines: string[] = [];

  for (const e of affected) {
    const d = decisions[e.id]!;
    if (d.type === "move") {
      const v = run.scenario.venues.find((x) => x.id === d.venueId)!;
      e.venue = v.id;
      e.status = "moved";
      e.note = `Relocated to ${v.name}`;
      lines.push(`${e.id} moved to ${v.name}`);
    } else if (d.type === "cut") {
      e.status = "cut";
      e.cost = 0;
      e.note = "Cut in venue crisis";
      lines.push(`${e.id} cut`);
    }
  }
  for (const e of affected) {
    const d = decisions[e.id]!;
    if (d.type !== "merge") continue;
    const t = run.scenario.events.find((x) => x.id === d.targetId)!;
    t.name = `${t.name} + ${e.name}`;
    t.cost = Math.max(t.cost, e.cost);
    t.note = `Merged with ${e.id}; session combo`;
    e.status = "merged";
    e.cost = 0;
    e.note = `Content merged into ${t.id}`;
    lines.push(`${e.id} merged into ${t.id}`);
  }

  const label = `Custom plan: ${ev.moved} moved, ${ev.merged} merged, ${ev.cut} cut`;
  const optionId = ev.merged > 0 ? "merge" : ev.cut > 0 ? "trim" : "redistribute";
  run.state.spend += ev.delta;
  run.state.decisions.push({ crisis: 2, option: optionId, label });
  run.state.changelog.push({
    title: "INTERRUPTION 2 — Two venues closed",
    detail: `Decision: ${label}. ${lines.join("; ")}.`,
    delta: ev.delta,
    ts: new Date().toISOString(),
  });
  run.state.phase = 3;
  run.updatedAt = new Date().toISOString();
  return run;
}

/* ---------- Phase 3: sponsor cut (interactive budget surgery) ---------- */

export function beginPhase3(run: CrisisRun): CrisisRun {
  const reduced = Math.round((run.state.budgetOriginal * (1 - run.params.cutPct)) / 500) * 500;
  run.state.budgetCurrent = reduced;
  run.state.changelog.push({
    title: "INTERRUPTION 3 — Sponsor withdraws",
    detail: `Funding drops ${(run.params.cutPct * 100).toFixed(0)}%. New ceiling: ${formatINR(reduced)} (was ${formatINR(run.state.budgetOriginal)}). Rework the programme to fit.`,
    delta: 0,
    ts: new Date().toISOString(),
  });
  run.updatedAt = new Date().toISOString();
  return run;
}

export type CutChoice = "keep" | "scale" | "cut";

export function computeSpendWithChoices(run: CrisisRun, choices: Record<string, CutChoice>): number {
  let spend = run.state.spend;
  for (const e of run.scenario.events) {
    const ch = choices[e.id] ?? "keep";
    if (ch === "cut") spend -= e.cost;
    else if (ch === "scale") spend -= Math.round(e.cost * (1 - SCALE_FACTOR));
  }
  return Math.max(0, spend);
}

export interface EventChoiceInfo {
  id: string;
  name: string;
  cost: number;
  priority: number;
  status: string;
  affected: boolean; // was touched by earlier crises
}

export function eventChoiceList(run: CrisisRun): EventChoiceInfo[] {
  return run.scenario.events
    .filter((e) => e.status !== "cut" && e.status !== "merged")
    .map((e) => ({
      id: e.id,
      name: e.name,
      cost: e.cost,
      priority: e.priority,
      status: e.status,
      affected: e.status !== "active",
    }))
    .sort((a, b) => a.priority - b.priority || a.cost - b.cost);
}

/** Greedy recommended cut list: sacrifice P3 first (smallest first for granularity), then P2. */
export function recommendChoices(run: CrisisRun): Record<string, CutChoice> {
  const choices: Record<string, CutChoice> = {};
  for (const e of run.scenario.events) choices[e.id] = "keep";
  const budget = run.state.budgetCurrent;
  let spend = run.state.spend;
  if (spend <= budget) return choices;
  const candidates = eventChoiceList(run);
  // P3 smallest cost first for fine granularity
  for (const c of candidates.filter((x) => x.priority === 3)) {
    if (spend <= budget) break;
    choices[c.id] = "cut";
    spend -= c.cost;
  }
  if (spend > budget) {
    // try scaling every remaining P3/P2 event down 20%
    for (const c of candidates.filter((x) => x.priority <= 2 && choices[x.id] === "keep")) {
      if (spend <= budget) break;
      choices[c.id] = "scale";
      spend -= Math.round(c.cost * 0.2);
    }
  }
  if (spend > budget) {
    // last resort: cut P2 smallest first
    for (const c of candidates.filter((x) => x.priority === 2).sort((a, b) => a.cost - b.cost)) {
      if (spend <= budget) break;
      choices[c.id] = "cut";
      spend -= c.cost;
    }
  }
  return choices;
}

export function applyPhase3(run: CrisisRun, choices: Record<string, CutChoice>): CrisisRun {
  const before = run.state.spend;
  for (const e of run.scenario.events) {
    const ch = choices[e.id] ?? "keep";
    if (ch === "cut") {
      if (e.status !== "cut" && e.status !== "merged") {
        run.state.spend -= e.cost;
        e.status = "cut";
        e.cost = 0;
        e.note = "Cancelled in budget rework";
      }
    } else if (ch === "scale") {
      const saved = Math.round(e.cost * (1 - SCALE_FACTOR));
      e.cost -= saved;
      run.state.spend -= saved;
      e.status = e.status === "active" ? "scaled" : e.status;
      e.note = "Scaled down 20% (leaner production)";
    }
  }
  const cutCount = run.scenario.events.filter((e) => e.status === "cut").length;
  const scaledCount = run.scenario.events.filter((e) => e.status === "scaled").length;
  run.state.decisions.push({
    crisis: 3,
    option: "surgery",
    label: `Budget surgery: cut ${cutCount} total, scaled ${scaledCount}`,
  });
  run.state.changelog.push({
    title: "INTERRUPTION 3 — Budget rework locked",
    detail: `Cancelled ${cutCount} activities and scaled ${scaledCount} down 20%. Spend fell from ${formatINR(before)} to ${formatINR(run.state.spend)} against a ${formatINR(run.state.budgetCurrent)} ceiling.`,
    delta: run.state.spend - before,
    ts: new Date().toISOString(),
  });
  run.state.phase = 4;
  run.updatedAt = new Date().toISOString();
  return run;
}

/* ---------- Final scoring (official rubric: 100 pts) ---------- */

export function scoreRun(run: CrisisRun): ScoreBreakdown {
  const events = run.scenario.events;
  const total = events.length;
  const keptEvents = events.filter(
    (e) => e.status === "active" || e.status === "moved" || e.status === "scaled",
  );
  const kept = keptEvents.length;
  const mergedCount = events.filter((e) => e.status === "merged").length;

  // 1. Completing planned events (30)
  const completionScore = Math.round(((kept + mergedCount * 0.5) / total) * 30);

  // 2. Budget efficiency (20)
  const spend = run.state.spend;
  const budget = run.state.budgetCurrent;
  const within = spend <= budget;
  const utilization = budget > 0 ? Math.min(1, spend / budget) : 0;
  const budgetScore = (within ? 12 : Math.max(0, 12 - (spend - budget) / 5000)) +
    Math.round(utilization * 8);

  // 3. Resource allocation (20)
  const resourceNotes: string[] = [];
  let resScore = 8;
  const movedCount = events.filter((e) => e.status === "moved").length;
  if (movedCount > 0) { resScore += 4; resourceNotes.push(`${movedCount} events relocated to load-balanced venues.`); }
  if (mergedCount > 0) { resScore += 4; resourceNotes.push(`${mergedCount} events merged — shared resources, no idle capacity.`); }
  const headlined = events.find((e) => e.id === run.params.headlineId);
  if (headlined && headlined.status !== "cut") { resScore += 4; resourceNotes.push("Prime headline slot preserved for attendee experience."); }
  else { resourceNotes.push("Headline slot lost — morale impact."); }
  // leftover waste penalty
  const leftover = budget - spend;
  if (leftover > budget * 0.15) { resScore -= 4; resourceNotes.push(`₹${leftover.toLocaleString("en-IN")} idle (>15% of budget) — under-utilised.`); }
  const resourcesScore = Math.max(0, Math.min(20, Math.round(resScore)));

  // 4. Adaptability (20)
  const adaptNotes: string[] = [];
  let adaptScore = 0;
  const d1 = run.state.decisions.find((d) => d.crisis === 1);
  if (d1?.option === "showcase") { adaptScore += 12; adaptNotes.push("Turned a cancellation into a community win (student showcase)."); }
  else if (d1?.option === "replace") { adaptScore += 9; adaptNotes.push("Fast replacement booking kept star power."); }
  else { adaptScore += 5; adaptNotes.push("Slot cancelled — saved cash but hurt momentum."); }
  const d2 = run.state.decisions.find((d) => d.crisis === 2);
  if (d2?.option === "redistribute") { adaptScore += 5; adaptNotes.push("Full redistribution — every event found a home."); }
  else if (d2?.option === "merge") { adaptScore += 4; adaptNotes.push("Smart consolidation of overlapping sessions."); }
  else { adaptScore += 3; adaptNotes.push("Trimmed low-priority events under venue pressure."); }
  if (within && utilization > 0.9) { adaptScore += 3; adaptNotes.push(`Landed at ${(utilization * 100).toFixed(1)}% budget utilization.`); }
  const adaptabilityScore = Math.max(0, Math.min(20, Math.round(adaptScore)));

  // 5. Consistency (10)
  const notes: string[] = [];
  let consScore = 10;
  // every surviving event must sit in an open venue
  const homeless = keptEvents.filter((e) => run.params.closedVenueIds.includes(e.venue));
  if (homeless.length > 0) { consScore -= 6; notes.push(`${homeless.length} events still booked in CLOSED venues.`); }
  if (!within) { consScore -= 4; notes.push("Budget exceeded — plan is not fundable."); } else notes.push("Plan is fully funded within the reduced budget.");
  if (run.state.decisions.length >= 3) notes.push("All three interruptions handled with explicit decisions.");
  const consistencyScore = Math.max(0, consScore);

  const breakdown: ScoreBreakdown = {
    completion: { score: Math.min(30, completionScore), max: 30, kept, total },
    budget: { score: Math.min(20, Math.round(budgetScore)), max: 20, spend, budget, utilization },
    resources: { score: resourcesScore, max: 20, notes: resourceNotes },
    adaptability: { score: adaptabilityScore, max: 20, notes: adaptNotes },
    consistency: { score: consistencyScore, max: 10, notes },
    total: 0,
  };
  breakdown.total =
    breakdown.completion.score + breakdown.budget.score + breakdown.resources.score +
    breakdown.adaptability.score + breakdown.consistency.score;
  return breakdown;
}

export function gradeFor(total: number): { grade: string; blurb: string } {
  if (total >= 90) return { grade: "S", blurb: "Legendary crisis command — judges would hire you." };
  if (total >= 75) return { grade: "A", blurb: "Excellent recovery. The fest lives on in style." };
  if (total >= 60) return { grade: "B", blurb: "Solid save. Some scars, zero disasters." };
  if (total >= 45) return { grade: "C", blurb: "The fest survived… barely." };
  return { grade: "D", blurb: "The committee is asking questions." };
}
