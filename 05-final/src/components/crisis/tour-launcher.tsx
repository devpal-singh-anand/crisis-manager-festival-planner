"use client";

import { Compass, MapPinned, Sparkles, Zap } from "lucide-react";

export function TourLauncher({
  onQuick,
  onFull,
  onConfigure,
}: {
  onQuick: () => void;
  onFull: () => void;
  onConfigure: () => void;
}) {
  const items = [
    { n: "1", icon: <Zap className="h-4 w-4 text-amber-300" />, t: "Quick intro", d: "3 steps · narrated", on: onQuick },
    { n: "2", icon: <MapPinned className="h-4 w-4 text-red-300" />, t: "Full guided tour", d: "Case A or B · live on the real console", on: onFull },
    { n: "3", icon: <Sparkles className="h-4 w-4 text-teal-300" />, t: "Configure my own case", d: "Spotlights the real panel", on: onConfigure },
  ];
  return (
    <div className="mb-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3">
      <div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-zinc-400 uppercase">
        <Compass className="h-3.5 w-3.5 text-amber-400" /> Take a tour
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {items.map((i) => (
          <button
            key={i.n}
            type="button"
            onClick={i.on}
            className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2.5 text-left transition-colors hover:border-amber-600/60 hover:bg-zinc-900"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900">{i.icon}</span>
            <span className="min-w-0">
              <span className="block text-[13px] font-bold text-zinc-100">
                {i.n} · {i.t}
              </span>
              <span className="block truncate text-[11px] text-zinc-500">{i.d}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
