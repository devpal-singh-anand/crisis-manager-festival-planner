"use client";

import * as React from "react";
import { motion, useInView } from "framer-motion";
import type { FestEvent } from "@/lib/crisis/types";
import { PRIORITY_LABEL } from "@/lib/crisis/data";
import { formatMoney, localizeText, useCurrency } from "@/lib/crisis/currency";

/* ---------- animated number ---------- */

export function CountUp({
  value,
  prefix = "",
  money = false,
  className,
}: {
  value: number;
  prefix?: string;
  /** value is an INR amount: animate it and show it in the selected currency */
  money?: boolean;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    const dur = 1100;
    let raf: number;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return (
    <span ref={ref} className={className}>
      {money ? (
        formatMoney(display)
      ) : (
        <>
          {prefix}
          {display.toLocaleString("en-IN")}
        </>
      )}
    </span>
  );
}

/* ---------- live budget gauge ---------- */

export function BudgetGauge({
  spend,
  budget,
  originalBudget,
}: {
  spend: number;
  budget: number;
  originalBudget?: number;
}) {
  const over = spend > budget;
  const pct = Math.min(100, (spend / Math.max(1, budget)) * 100);
  const leftover = budget - spend;
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 backdrop-blur">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium tracking-widest text-zinc-500 uppercase">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              over ? "bg-red-500 animate-pulse" : "bg-emerald-500 animate-pulse"
            }`}
          />
          {over ? "OVER BUDGET" : "BUDGET LIVE"}
        </div>
        {originalBudget && originalBudget !== budget && (
          <div className="text-xs text-zinc-500 line-through">{formatMoney(originalBudget)}</div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-mono text-2xl font-bold tracking-tight text-zinc-100 tabular-nums sm:text-3xl">
          {formatMoney(spend)}
        </span>
        <span className="text-sm text-zinc-500">/ {formatMoney(budget)}</span>
        <span
          className={`ml-auto rounded-md px-2 py-1 font-mono text-xs font-semibold ${
            over ? "bg-red-950 text-red-400" : "bg-emerald-950 text-emerald-400"
          }`}
        >
          {over ? `+${formatMoney(-leftover)} over` : `${formatMoney(leftover)} headroom`}
        </span>
      </div>
      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
        <motion.div
          className={`h-full rounded-full ${over ? "bg-gradient-to-r from-red-600 to-red-400" : "bg-gradient-to-r from-emerald-600 to-emerald-400"}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 60, damping: 16 }}
        />
      </div>
    </div>
  );
}

/* ---------- event status chip ---------- */

const STATUS_STYLES: Record<string, string> = {
  active: "border-zinc-700/60 bg-zinc-800/40 text-zinc-200",
  moved: "border-amber-700/60 bg-amber-950/40 text-amber-300",
  scaled: "border-yellow-700/60 bg-yellow-950/30 text-yellow-200",
  merged: "border-teal-700/60 bg-teal-950/30 text-teal-300",
  cut: "border-red-900/60 bg-red-950/30 text-red-500 line-through opacity-70",
};

const STATUS_TAG: Record<string, string> = {
  active: "",
  moved: "RELOCATED",
  scaled: "SCALED −20%",
  merged: "MERGED",
  cut: "CUT",
};

export function EventChip({ event, compact = false }: { event: FestEvent; compact?: boolean }) {
  useCurrency(); // re-render when the currency or rates change
  const [show, setShow] = React.useState(false);
  const style = STATUS_STYLES[event.status] ?? STATUS_STYLES.active;
  return (
    <div
      className={`group relative rounded-lg border px-2.5 py-2 transition-all duration-200 hover:scale-[1.03] ${style}`}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] text-zinc-500">{event.id}</span>
        {event.priority === 1 && <span className="text-[10px] text-amber-400">★</span>}
      </div>
      <div className={`text-[11px] leading-tight font-medium ${compact ? "line-clamp-1" : ""}`}>
        {event.name}
      </div>
      <div className="mt-1 flex items-center justify-between text-[10px]">
        <span className="text-zinc-500">
          {event.status === "cut" || event.status === "merged" ? "—" : formatMoney(event.cost)}
        </span>
        <span className="text-zinc-600">{event.venue}</span>
      </div>
      {STATUS_TAG[event.status] && (
        <div className="mt-1 text-[9px] font-bold tracking-wider">{STATUS_TAG[event.status]}</div>
      )}
      {show && (event.note || !compact) && (
        <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 hidden w-48 -translate-x-1/2 rounded-md border border-zinc-700 bg-zinc-950 p-2 text-[10px] leading-snug text-zinc-300 shadow-xl sm:block">
          <div className="font-semibold text-zinc-100">{event.name}</div>
          <div>{PRIORITY_LABEL[event.priority as 1 | 2 | 3]} · Day {event.day} · {event.category}</div>
          {event.note && <div className="mt-1 text-amber-300/90">{localizeText(event.note)}</div>}
        </div>
      )}
    </div>
  );
}

/* ---------- phase timeline ---------- */

const PHASES = [
  { n: 1, title: "Speaker cancels", icon: "🎙️" },
  { n: 2, title: "Venues close", icon: "🏗️" },
  { n: 3, title: "Sponsor cuts 30%", icon: "💸" },
  { n: 4, title: "Final report", icon: "📊" },
];

export function PhaseTimeline({ phase, cutPct }: { phase: number; cutPct: number }) {
  const phases = PHASES.map((p, i) =>
    i === 2 ? { ...p, title: `Sponsor cuts ${(cutPct * 100).toFixed(0)}%` } : p,
  );
  return (
    <ol className="flex items-center gap-0">
      {phases.map((p, i) => {
        const done = phase > p.n;
        const current = phase === p.n;
        return (
          <li key={p.n} className="flex min-w-0 flex-1 items-center">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm transition-all ${
                  done
                    ? "border-emerald-600 bg-emerald-950 text-emerald-300"
                    : current
                      ? "border-amber-400 bg-amber-950 text-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.45)]"
                      : "border-zinc-800 bg-zinc-900 text-zinc-600"
                } ${current ? "animate-pulse" : ""}`}
              >
                {p.icon}
              </div>
              <div className="hidden min-w-0 sm:block">
                <div
                  className={`truncate text-xs font-semibold ${
                    current ? "text-amber-300" : done ? "text-emerald-400" : "text-zinc-500"
                  }`}
                >
                  {p.title}
                </div>
                <div className="text-[10px] text-zinc-600">
                  {done ? "Resolved" : current ? "In progress" : "Pending"}
                </div>
              </div>
            </div>
            {i < phases.length - 1 && (
              <div
                className={`mx-2 h-px flex-1 ${done ? "bg-emerald-700/60" : "bg-zinc-800"}`}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- ops log feed ---------- */

export function OpsLog({ entries }: { entries: Array<{ title: string; detail: string; delta: number; ts: string }> }) {
  useCurrency(); // re-render when the currency or rates change
  const log = [...entries].reverse();
  return (
    <div className="max-h-96 overflow-y-auto pr-1 custom-scroll">
      <div className="space-y-3">
        {log.map((e, i) => (
          <motion.div
            key={`${e.ts}-${i}`}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i * 0.05, 0.3) }}
            className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-bold tracking-wide text-amber-300/90">{e.title}</div>
              {e.delta !== 0 && (
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    e.delta < 0 ? "bg-emerald-950 text-emerald-400" : "bg-red-950 text-red-400"
                  }`}
                >
                  {e.delta < 0 ? "▼" : "▲"} {formatMoney(Math.abs(e.delta))}
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">{localizeText(e.detail)}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
