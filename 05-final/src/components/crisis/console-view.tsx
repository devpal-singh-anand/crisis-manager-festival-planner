"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Lock, ScissorsLineDashed, Wand2 } from "lucide-react";
import type { CrisisRun } from "@/lib/crisis/types";
import { PRIORITY_LABEL } from "@/lib/crisis/data";
import {
  phase1Options,
  phase2Options,
  eventsInClosedVenues,
  eventChoiceList,
  computeSpendWithChoices,
  recommendChoices,
  isDynamicRun,
  phase1Dynamic,
  openVenuesOf,
  venueLoads,
  autoFillPhase2,
  mergeCandidates,
  evaluatePhase2Dynamic,
  type Phase2Decisions,
  type CutChoice,
} from "@/lib/crisis/engine";
import { BudgetGauge, EventChip, OpsLog, PhaseTimeline } from "./bits";
import { formatMoney, localizeText, useCurrency } from "@/lib/crisis/currency";

export function ConsoleView({
  run,
  onDecide,
  onDecideCustom1,
  onDecideCustom2,
  onLock,
  onHome,
}: {
  run: CrisisRun;
  onDecide: (phase: 1 | 2, optionId: string) => void;
  onDecideCustom1: (replacementCost: number) => void;
  onDecideCustom2: (decisions: Phase2Decisions) => void;
  onLock: (choices: Record<string, CutChoice>) => void;
  onHome: () => void;
}) {
  useCurrency(); // re-render when the currency or rates change
  const isReport = run.state.phase === 4;
  return (
    <div className="space-y-6">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold tracking-[0.25em] text-amber-400/80 uppercase">
            Live operation · {run.kind === "custom" ? "custom scenario" : `case ${run.kind}`}
          </div>
          <h2 className="text-xl font-bold text-zinc-100 sm:text-2xl">
            {run.scenario.festivalName} — {run.name}
          </h2>
        </div>
        <Button
          variant="outline"
          onClick={onHome}
          className="border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
        >
          Command centre
        </Button>
      </div>

      <div data-tour="timeline" className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 backdrop-blur">
        <PhaseTimeline phase={run.state.phase} cutPct={run.params.cutPct} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          {!isReport && (
            <div data-tour={run.state.phase === 3 ? "surgery" : "crisis-card"}>
              <CrisisCard run={run} onDecide={onDecide} onDecideCustom1={onDecideCustom1} onDecideCustom2={onDecideCustom2} onLock={onLock} />
            </div>
          )}
          {isReport && (
            <div data-tour="report" className="rounded-2xl border border-emerald-900/50 bg-gradient-to-b from-emerald-950/30 to-zinc-900/60 p-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                <div>
                  <h3 className="text-lg font-bold text-emerald-300">Festival stabilised</h3>
                  <p className="text-xs text-zinc-400">
                    All three interruptions resolved. See the final report tab below for the full
                    scored plan.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* programme grid */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-wide text-zinc-200 uppercase">
                Programme map — {run.scenario.events.length} activities
              </h3>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                <LegendDot className="bg-zinc-500" label="Active" />
                <LegendDot className="bg-amber-400" label="Moved" />
                <LegendDot className="bg-yellow-300" label="Scaled" />
                <LegendDot className="bg-teal-400" label="Merged" />
                <LegendDot className="bg-red-500" label="Cut" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {run.scenario.events.map((e) => (
                <EventChip key={e.id} event={e} />
              ))}
            </div>
          </div>
        </div>

        {/* right rail */}
        <div data-tour="right-rail" className="space-y-4 lg:sticky lg:top-4 lg:self-start">
          <BudgetGauge
            spend={run.state.spend}
            budget={run.state.budgetCurrent}
            originalBudget={
              run.state.budgetCurrent !== run.state.budgetOriginal ? run.state.budgetOriginal : undefined
            }
          />
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
            <h4 className="mb-3 text-xs font-bold tracking-[0.2em] text-zinc-400 uppercase">
              Ops log
            </h4>
            <OpsLog entries={run.state.changelog} />
          </div>
        </div>
      </div>
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-zinc-500">
      <span className={`inline-block h-2 w-2 rounded-full ${className}`} />
      {label}
    </span>
  );
}

/* ---------- crisis intro + decision cards ---------- */

function CrisisCard({
  run,
  onDecide,
  onDecideCustom1,
  onDecideCustom2,
  onLock,
}: {
  run: CrisisRun;
  onDecide: (phase: 1 | 2, optionId: string) => void;
  onDecideCustom1: (replacementCost: number) => void;
  onDecideCustom2: (decisions: Phase2Decisions) => void;
  onLock: (choices: Record<string, CutChoice>) => void;
}) {
  useCurrency();
  const phase = run.state.phase as 1 | 2 | 3;

  if (phase === 3) return <Phase3Surgery run={run} onLock={onLock} />;
  // custom crises get full control; Case A and Case B keep the fixed three-option cards below
  if (isDynamicRun(run)) {
    return phase === 1 ? (
      <Phase1Dynamic run={run} onPick={onDecideCustom1} />
    ) : (
      <Phase2Dynamic run={run} onPick={onDecideCustom2} />
    );
  }

  const options = phase === 1 ? phase1Options(run) : phase2Options(run);
  const intro =
    phase === 1 ? <Phase1Intro run={run} /> : <Phase2Intro run={run} />;

  return (
    <div className="space-y-4">
      {intro}
      <div className="grid gap-3 md:grid-cols-3">
        {options.map((o, i) => (
          <motion.button
            key={o.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            whileHover={{ y: -3, scale: 1.01 }}
            onClick={() => {
              toast.success(`Decision locked: ${o.label}`);
              onDecide(phase, o.id);
            }}
            className={`group flex flex-col rounded-2xl border p-4 text-left backdrop-blur transition-colors ${
              o.tone === "bold"
                ? "border-amber-800/60 bg-gradient-to-b from-amber-950/40 to-zinc-900/60 hover:border-amber-600"
                : o.tone === "cheap"
                  ? "border-emerald-800/60 bg-gradient-to-b from-emerald-950/40 to-zinc-900/60 hover:border-emerald-600"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-600"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  o.delta < 0 ? "bg-emerald-950 text-emerald-400" : "bg-red-950 text-red-400"
                }`}
              >
                {o.delta < 0 ? "SAVE " : "COST "}
                {formatMoney(Math.abs(o.delta))}
              </span>
              <span className="text-[10px] tracking-wider text-zinc-500 uppercase">{o.tone}</span>
            </div>
            <h4 className="mt-2 text-[15px] font-bold text-zinc-100">{o.label}</h4>
            <p className="mt-1.5 flex-1 text-[12px] leading-relaxed text-zinc-400">{localizeText(o.detail)}</p>
            <div className="mt-3 text-[11px] font-medium text-zinc-500">{o.impact}</div>
            <div className="mt-3 flex items-center justify-end">
              <span className="text-xs font-bold text-amber-300 opacity-0 transition-opacity group-hover:opacity-100">
                LOCK IT IN →
              </span>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function Phase1Intro({ run }: { run: CrisisRun }) {
  const h = run.scenario.events.find((e) => e.id === run.params.headlineId)!;
  return (
    <CrisisIntro
      badge="INTERRUPTION 1/3"
      title={`“${h.name}” just fell apart`}
      icon={<AlertTriangle className="h-5 w-5 text-red-400" />}
      lines={[
        `T-minus 3 days to ${run.scenario.festivalName}. The headliner's agent calls — the artist is out.`,
        `That slot is worth ${formatMoney(h.baseCost)} of the ${formatMoney(run.state.budgetOriginal)} budget and anchors Day ${h.day} attendance.`,
        "The PR cycle, the ticket momentum, and the budget all hang on your next call.",
      ]}
    />
  );
}

function Phase2Intro({ run }: { run: CrisisRun }) {
  const vs = run.params.closedVenueIds.map((id) => run.scenario.venues.find((v) => v.id === id)!);
  const affected = eventsInClosedVenues(run);
  return (
    <CrisisIntro
      badge="INTERRUPTION 2/3"
      title={`${vs[0].name} & ${vs[1].name} are closed`}
      icon={<AlertTriangle className="h-5 w-5 text-red-400" />}
      lines={[
        "9:00 PM — the safety inspector seals both venues: structural damage. No events may run there.",
        `${affected.length} activities are now homeless: ${affected.map((e) => e.id).join(", ")}.`,
        "Move them, merge them, or cut them — every option has a price.",
      ]}
    />
  );
}

function CrisisIntro({
  badge,
  title,
  icon,
  lines,
}: {
  badge: string;
  title: string;
  icon: React.ReactNode;
  lines: string[];
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-red-900/50 bg-gradient-to-br from-red-950/30 via-zinc-900/60 to-zinc-900/40 p-5">
      <div className="pointer-events-none absolute -top-24 -right-24 h-48 w-48 rounded-full bg-red-500/10 blur-3xl" />
      <div className="flex items-center gap-2">
        {icon}
        <span className="rounded-full border border-red-800/60 bg-red-950/60 px-2 py-0.5 text-[10px] font-bold tracking-[0.2em] text-red-300 uppercase">
          {badge}
        </span>
      </div>
      <h3 className="mt-3 text-xl font-bold text-zinc-100">{title}</h3>
      <div className="mt-2 space-y-1.5">
        {lines.map((l, i) => (
          <p key={i} className="text-[13px] leading-relaxed text-zinc-400">
            {l}
          </p>
        ))}
      </div>
    </div>
  );
}

/* ---------- custom crises only: dynamic interruption 1 & 2 ----------
 * Case A and Case B never reach this code: they keep the three fixed, hardcoded option cards above.
 */

const roundTo500 = (n: number) => Math.round(n / 500) * 500;

function Phase1Dynamic({ run, onPick }: { run: CrisisRun; onPick: (replacementCost: number) => void }) {
  const h = run.scenario.events.find((e) => e.id === run.params.headlineId)!;
  const base = h.baseCost;
  const presets = [
    { label: "Cancel the slot", cost: 0 },
    { label: "Student showcase", cost: roundTo500(base * 0.08) },
    { label: "Indie replacement", cost: roundTo500(base * 0.55) },
    { label: "Full-price star", cost: base },
  ];
  const [cost, setCost] = React.useState(presets[1].cost);
  const choice = phase1Dynamic(run, cost);
  const newSpend = run.state.spend + choice.delta;

  return (
    <div className="space-y-4">
      <Phase1Intro run={run} />
      <div data-tour="p1-price" className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
        <div className="text-[11px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
          You set the price of the replacement
        </div>
        <p className="mt-1 text-[12px] text-zinc-500">
          The slot was worth {formatMoney(base)}. Pick a preset or drag the price anywhere from {formatMoney(0)} to {formatMoney(base)}.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setCost(p.cost)}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                cost === p.cost
                  ? "border-amber-500 bg-amber-950/40 text-amber-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500"
              }`}
            >
              {p.label} · {formatMoney(p.cost)}
            </button>
          ))}
        </div>
        <input
          type="range"
          aria-label="Replacement price"
          min={0}
          max={base}
          step={500}
          value={cost}
          onChange={(e) => setCost(Number(e.target.value))}
          className="mt-4 w-full accent-amber-500"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[15px] font-bold text-zinc-100">{choice.label}</div>
            <div className="text-[11px] text-zinc-500">
              Committed spend becomes {formatMoney(newSpend)} (budget {formatMoney(run.state.budgetOriginal)})
            </div>
          </div>
          <span
            className={`rounded px-2 py-1 font-mono text-[11px] font-bold ${
              choice.delta < 0 ? "bg-emerald-950 text-emerald-400" : "bg-red-950 text-red-400"
            }`}
          >
            {choice.delta < 0 ? "SAVE " : "COST "}
            {formatMoney(Math.abs(choice.delta))}
          </span>
        </div>
      </div>
      <Button
        data-tour="p1-lock"
        onClick={() => {
          toast.success(`Decision locked: ${choice.label}`);
          onPick(cost);
        }}
        className="w-full bg-gradient-to-r from-amber-500 to-orange-600 font-bold text-zinc-950 hover:from-amber-400"
      >
        <Lock className="mr-2 h-4 w-4" /> Lock it in
      </Button>
    </div>
  );
}

type DecKind = "move" | "merge" | "cut";

function Phase2Dynamic({ run, onPick }: { run: CrisisRun; onPick: (d: Phase2Decisions) => void }) {
  const affected = React.useMemo(() => eventsInClosedVenues(run), [run]);
  const open = React.useMemo(() => openVenuesOf(run), [run]);
  const loads = React.useMemo(() => venueLoads(run), [run]);
  const suggested = React.useMemo(() => autoFillPhase2(run), [run]);
  const [dec, setDec] = React.useState<Phase2Decisions>({});

  const ev = evaluatePhase2Dynamic(run, dec);
  const newSpend = run.state.spend + ev.delta;
  const undecided = affected.filter((e) => !dec[e.id]).length;
  const ready = ev.errors.length === 0 && undecided === 0;

  const choose = (id: string, kind: DecKind) => {
    setDec((p) => {
      if (kind === "move") {
        const s = suggested[id];
        return { ...p, [id]: { type: "move", venueId: s?.type === "move" ? s.venueId : open[0].id } };
      }
      if (kind === "cut") return { ...p, [id]: { type: "cut" } };
      return { ...p, [id]: { type: "merge", targetId: "" } };
    });
  };

  return (
    <div className="space-y-4">
      <Phase2Intro run={run} />
      <div data-tour="p2-rows" className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="text-[11px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
            Decide for each homeless activity
          </div>
          <Button
            data-tour="p2-autofill"
            variant="outline"
            size="sm"
            onClick={() => {
              setDec(suggested);
              toast.info("Every activity moved to the quietest open venue. Change anything you like.");
            }}
            className="border-amber-700/60 bg-amber-950/30 font-bold text-amber-300 hover:bg-amber-900/30"
          >
            <Wand2 className="mr-1.5 h-4 w-4" /> Auto-fill: move all
          </Button>
        </div>
        <div className="space-y-1.5">
          {affected.map((e) => {
            const d = dec[e.id];
            const kind = d?.type;
            const delta = ev.perEvent[e.id];
            return (
              <div
                key={e.id}
                className={`rounded-lg border px-3 py-2 ${
                  kind === "cut"
                    ? "border-red-900/60 bg-red-950/20"
                    : kind === "merge"
                      ? "border-teal-900/60 bg-teal-950/20"
                      : kind === "move"
                        ? "border-amber-900/50 bg-amber-950/10"
                        : "border-zinc-800 bg-zinc-900/50"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <span className="w-9 shrink-0 font-mono text-[10px] text-zinc-500">{e.id}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-zinc-200">{e.name}</span>
                  <span className="shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">{formatMoney(e.cost)}</span>
                  <div className="flex shrink-0 overflow-hidden rounded-md border border-zinc-700">
                    {(["move", "merge", "cut"] as DecKind[]).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => choose(e.id, k)}
                        className={`px-2 py-1 text-[10px] font-bold uppercase transition-colors ${
                          kind === k
                            ? k === "cut"
                              ? "bg-red-600 text-white"
                              : k === "merge"
                                ? "bg-teal-500 text-zinc-950"
                                : "bg-amber-500 text-zinc-950"
                            : "bg-zinc-900 text-zinc-500 hover:bg-zinc-800"
                        }`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
                {d?.type === "move" && (
                  <select
                    aria-label={`Venue for ${e.id}`}
                    value={d.venueId}
                    onChange={(x) => setDec((p) => ({ ...p, [e.id]: { type: "move", venueId: x.target.value } }))}
                    className="mt-2 w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[12px] text-zinc-200"
                  >
                    {open.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} · {loads[v.id] ?? 0} events already there
                      </option>
                    ))}
                  </select>
                )}
                {d?.type === "merge" && (
                  <select
                    aria-label={`Merge ${e.id} into`}
                    value={d.targetId}
                    onChange={(x) => setDec((p) => ({ ...p, [e.id]: { type: "merge", targetId: x.target.value } }))}
                    className="mt-2 w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[12px] text-zinc-200"
                  >
                    <option value="">Merge into which event?</option>
                    {mergeCandidates(run, e.id).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.id} · {t.name} · {formatMoney(t.cost)}
                      </option>
                    ))}
                  </select>
                )}
                {delta !== undefined && (
                  <div className={`mt-1.5 text-right font-mono text-[10px] ${delta < 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {delta < 0 ? "saves " : "costs "}
                    {formatMoney(Math.abs(delta))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-[12px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-zinc-400">
            {ev.moved} moved · {ev.merged} merged · {ev.cut} cut
            {undecided > 0 ? ` · ${undecided} undecided` : ""}
          </span>
          <span className={`font-mono font-bold ${ev.delta < 0 ? "text-emerald-400" : "text-red-400"}`}>
            {ev.delta < 0 ? "SAVE " : "COST "}
            {formatMoney(Math.abs(ev.delta))} → spend {formatMoney(newSpend)}
          </span>
        </div>
        {ev.errors.length > 0 && (
          <ul className="mt-2 space-y-0.5 text-[11px] text-amber-400">
            {ev.errors.map((m) => (
              <li key={m}>• {m}</li>
            ))}
          </ul>
        )}
      </div>

      <Button
        data-tour="p2-lock"
        disabled={!ready}
        onClick={() => {
          toast.success("Venue plan locked.");
          onPick(dec);
        }}
        className={`w-full font-bold ${
          ready
            ? "bg-gradient-to-r from-amber-500 to-orange-600 text-zinc-950 hover:from-amber-400"
            : "bg-zinc-800 text-zinc-500"
        }`}
      >
        <Lock className="mr-2 h-4 w-4" />
        {ready ? "Lock the venue plan — resolve crisis 2" : "Decide every activity to lock"}
      </Button>
    </div>
  );
}

/* ---------- phase 3: interactive budget surgery ---------- */

function Phase3Surgery({ run, onLock }: { run: CrisisRun; onLock: (c: Record<string, CutChoice>) => void }) {
  const [choices, setChoices] = React.useState<Record<string, CutChoice>>(() => {
    const base: Record<string, CutChoice> = {};
    for (const e of run.scenario.events) base[e.id] = "keep";
    return base;
  });
  const [flash, setFlash] = React.useState(0);

  const items = React.useMemo(() => eventChoiceList(run), [run]);
  const liveSpend = React.useMemo(() => computeSpendWithChoices(run, choices), [run, choices]);
  const budget = run.state.budgetCurrent;
  const over = liveSpend > budget;
  const cuts = Object.values(choices).filter((c) => c === "cut").length;
  const scales = Object.values(choices).filter((c) => c === "scale").length;

  const setChoice = (id: string, c: CutChoice) => {
    setChoices((prev) => ({ ...prev, [id]: c }));
    setFlash((f) => f + 1);
  };

  const applyRecommended = () => {
    setChoices(recommendChoices(run));
    toast.info("Recommended surgery applied — tweak anything before locking.");
  };

  return (
    <div className="space-y-4">
      <CrisisIntro
        badge="INTERRUPTION 3/3"
        title="The sponsor just gutted the budget"
        icon={<ScissorsLineDashed className="h-5 w-5 text-red-400" />}
        lines={[
          `The anchor sponsor withdraws ${(run.params.cutPct * 100).toFixed(0)}% — your ceiling drops to ${formatMoney(budget)}.`,
          `Current committed spend: ${formatMoney(run.state.spend)}. You must perform budget surgery on the programme.`,
          "Cut activities outright, or scale any activity down 20%. The plan must land inside the new ceiling.",
        ]}
      />

      <div data-tour="surgery-gauge"><BudgetGauge spend={liveSpend} budget={budget} /></div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge variant="outline" className="border-zinc-700 bg-zinc-900 text-zinc-300">
            {cuts} cut
          </Badge>
          <Badge variant="outline" className="border-zinc-700 bg-zinc-900 text-zinc-300">
            {scales} scaled
          </Badge>
          <AnimatePresence mode="popLayout">
            <motion.span
              key={flash}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              className={`font-mono text-xs font-bold ${over ? "text-red-400" : "text-emerald-400"}`}
            >
              {over
                ? `Need to trim ${formatMoney(liveSpend - budget)} more`
                : `Fits with ${formatMoney(budget - liveSpend)} to spare`}
            </motion.span>
          </AnimatePresence>
        </div>
        <Button
          data-tour="recommended-cuts"
          variant="outline"
          size="sm"
          onClick={applyRecommended}
          className="border-amber-700/60 bg-amber-950/30 font-bold text-amber-300 hover:bg-amber-900/30"
        >
          <Wand2 className="mr-1.5 h-4 w-4" /> Apply recommended cuts
        </Button>
      </div>

      <div className="max-h-[420px] overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3 custom-scroll">
        <div className="space-y-1.5">
          {items.map((e) => (
            <div
              key={e.id}
              className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 transition-colors sm:flex-nowrap ${
                choices[e.id] === "cut"
                  ? "border-red-900/60 bg-red-950/20"
                  : choices[e.id] === "scale"
                    ? "border-yellow-800/60 bg-yellow-950/20"
                    : "border-zinc-800 bg-zinc-900/50"
              }`}
            >
              <span className="w-9 shrink-0 font-mono text-[10px] text-zinc-500">{e.id}</span>
              <span
                className={`min-w-0 flex-1 truncate text-[13px] font-medium ${
                  choices[e.id] === "cut" ? "text-zinc-500 line-through" : "text-zinc-200"
                }`}
              >
                {e.name}
              </span>
              <span className="hidden shrink-0 text-[10px] text-zinc-600 md:inline">
                {PRIORITY_LABEL[e.priority as 1 | 2 | 3]}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">
                {choices[e.id] === "cut" ? "—" : choices[e.id] === "scale" ? formatMoney(Math.round(e.cost * 0.8)) : formatMoney(e.cost)}
              </span>
              <div className="flex shrink-0 overflow-hidden rounded-md border border-zinc-700">
                {(["keep", "scale", "cut"] as CutChoice[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setChoice(e.id, c)}
                    className={`px-2 py-1 text-[10px] font-bold transition-colors ${
                      choices[e.id] === c
                        ? c === "cut"
                          ? "bg-red-600 text-white"
                          : c === "scale"
                            ? "bg-yellow-600 text-zinc-950"
                            : "bg-zinc-200 text-zinc-900"
                        : "bg-zinc-900 text-zinc-500 hover:bg-zinc-800"
                    }`}
                  >
                    {c === "keep" ? "KEEP" : c === "scale" ? "−20%" : "CUT"}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Button
        data-tour="lock-plan"
        disabled={over}
        onClick={() => {
          onLock(choices);
        }}
        className={`w-full font-bold ${
          over
            ? "bg-zinc-800 text-zinc-500"
            : "bg-gradient-to-r from-emerald-500 to-teal-600 text-zinc-950 hover:from-emerald-400"
        }`}
      >
        <Lock className="mr-2 h-4 w-4" />
        {over ? `Trim ${formatMoney(liveSpend - budget)} more to lock` : "Lock the plan — resolve crisis 3"}
      </Button>
    </div>
  );
}
