"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Download, RotateCcw, Trophy } from "lucide-react";
import type { CrisisRun } from "@/lib/crisis/types";
import { scoreRun, gradeFor } from "@/lib/crisis/engine";
import { formatMoney, localizeText, useCurrency } from "@/lib/crisis/currency";

export function ReportView({ run, onHome }: { run: CrisisRun; onHome: () => void }) {
  useCurrency(); // re-render when the currency or rates change
  const score = React.useMemo(() => scoreRun(run), [run]);
  const grade = gradeFor(score.total);

  interface RubricRow {
    label: string;
    score: number;
    max: number;
    extra?: string;
    notes?: string[];
  }

  const rows: RubricRow[] = [
    {
      label: "Completing planned events",
      ...score.completion,
      extra: `${score.completion.kept}/${score.completion.total} activities survived`,
    },
    {
      label: "Budget efficiency",
      ...score.budget,
      extra: `${formatMoney(score.budget.spend)} of ${formatMoney(score.budget.budget)} · ${(score.budget.utilization * 100).toFixed(1)}% utilized`,
    },
    { label: "Resource allocation", ...score.resources },
    { label: "Adaptability to interruptions", ...score.adaptability },
    { label: "Consistency & feasibility", ...score.consistency },
  ];

  function exportPlan() {
    const payload = {
      case: run.name,
      festival: run.scenario,
      crisisParams: run.params,
      decisions: run.state.decisions,
      changelog: run.state.changelog,
      finalSpend: run.state.spend,
      budget: run.state.budgetCurrent,
      score,
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `crisis-plan-${run.kind}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Plan exported as JSON");
  }

  return (
    <div className="space-y-6">
      {/* score hero */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900 via-zinc-900/60 to-zinc-950 p-6">
        <div className="pointer-events-none absolute -top-20 -left-20 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="flex flex-wrap items-center gap-6">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 120, damping: 12 }}
            className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border border-amber-700/50 bg-gradient-to-b from-amber-500/20 to-zinc-900"
          >
            <span className="text-3xl font-black text-amber-300">{score.total}</span>
            <span className="text-[10px] font-bold tracking-widest text-zinc-500">/ 100 PTS</span>
          </motion.div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <h3 className="text-xl font-bold text-zinc-100">
                Grade {grade.grade} — {grade.blurb}
              </h3>
            </div>
            <p className="mt-1 text-sm text-zinc-400">
              Final plan: {score.completion.kept} of 30 activities live ·{" "}
              {formatMoney(run.state.spend)} spent against the{" "}
              {formatMoney(run.state.budgetCurrent)} ceiling.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={exportPlan}
                className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
              >
                <Download className="mr-1.5 h-4 w-4" /> Export plan JSON
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onHome}
                className="border-amber-700/60 bg-amber-950/30 text-amber-300 hover:bg-amber-900/30"
              >
                <RotateCcw className="mr-1.5 h-4 w-4" /> Run another crisis
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* rubric rows */}
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((r, i) => (
          <motion.div
            key={r.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.07 }}
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-zinc-200">{r.label}</h4>
              <span className="font-mono text-sm font-bold text-amber-300">
                {r.score}
                <span className="text-zinc-600">/{r.max}</span>
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400"
                initial={{ width: 0 }}
                animate={{ width: `${(r.score / r.max) * 100}%` }}
                transition={{ delay: 0.2 + i * 0.07, type: "spring", stiffness: 60, damping: 15 }}
              />
            </div>
            <div className="mt-2 text-[11px] text-zinc-500">{localizeText(r.extra ?? "")}</div>
            <ul className="mt-2 space-y-1">
              {r.notes?.map((n, j) => (
                <li key={j} className="flex gap-1.5 text-[11px] leading-snug text-zinc-400">
                  <span className="text-zinc-600">·</span> {localizeText(n)}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>

      {/* explanation of changes */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
        <h3 className="mb-1 text-sm font-bold tracking-wide text-zinc-200 uppercase">
          Explanation of every change
        </h3>
        <p className="mb-4 text-xs text-zinc-500">
          Chronological decision trail — exactly what changed, why, and what it cost.
        </p>
        <div className="space-y-0">
          {run.state.changelog.map((e, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.4) }}
              className="relative border-l border-zinc-800 pb-4 pl-5"
            >
              <span className="absolute top-1 -left-[5px] h-2.5 w-2.5 rounded-full border border-amber-700 bg-zinc-900" />
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-amber-300/90">{e.title}</span>
                {e.delta !== 0 && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      e.delta < 0 ? "bg-emerald-950 text-emerald-400" : "bg-red-950 text-red-400"
                    }`}
                  >
                    {e.delta < 0 ? "saved" : "cost"} {formatMoney(Math.abs(e.delta))}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">{localizeText(e.detail)}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* final allocation table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
        <h3 className="mb-3 text-sm font-bold tracking-wide text-zinc-200 uppercase">
          Final festival plan
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {run.scenario.venues
            .filter((v) => !run.params.closedVenueIds.includes(v.id))
            .map((v) => {
              const events = run.scenario.events.filter(
                (e) => e.venue === v.id && e.status !== "cut" && e.status !== "merged",
              );
              const cost = events.reduce((s, e) => s + e.cost, 0);
              return (
                <div key={v.id} className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-zinc-200">{v.name}</span>
                    <span className="font-mono text-[11px] text-zinc-500">{formatMoney(cost)}</span>
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    {events.length === 0 && <div className="text-[11px] text-zinc-600">— empty —</div>}
                    {events.map((e) => (
                      <div key={e.id} className="flex justify-between text-[11px]">
                        <span
                          className={
                            e.status === "cut" ? "text-zinc-600 line-through" : "text-zinc-300"
                          }
                        >
                          {e.name}
                        </span>
                        <span className="text-zinc-500">
                          {e.status === "cut" || e.status === "merged" ? "" : formatMoney(e.cost)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          <div className="rounded-xl border border-red-900/50 bg-red-950/10 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold text-red-400">Closed / cut</span>
              <span className="font-mono text-[11px] text-zinc-600">not fundable</span>
            </div>
            <div className="mt-1.5 space-y-0.5">
              {run.scenario.events
                .filter((e) => e.status === "cut" || e.status === "merged")
                .map((e) => (
                  <div key={e.id} className="text-[11px] text-zinc-600 line-through">
                    {e.name}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
