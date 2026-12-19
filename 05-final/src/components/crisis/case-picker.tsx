"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Dice5, Flame, Scissors, SlidersHorizontal, Sparkles, Zap } from "lucide-react";
import { BASE_EVENTS, VENUES, CASE_A, CASE_B } from "@/lib/crisis/data";
import type { CaseKind, CrisisParams } from "@/lib/crisis/types";
import { formatMoney, localizeText } from "@/lib/crisis/currency";

export interface LaunchPayload {
  kind: CaseKind;
  name: string;
  params: CrisisParams;
  budget: number;
  festivalName: string;
}

export function CasePicker({ onLaunch }: { onLaunch: (p: LaunchPayload) => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <CaseCard
        icon={<Scissors className="h-5 w-5 text-amber-400" />}
        title="Case A — The 10% Trim"
        tag="Warm-up"
        budget={CASE_A.budget}
        cutPct={CASE_A.params.cutPct}
        desc="A gentler 10% cut (₹4.5L ceiling) with different venues closing. A warm-up to learn the controls before the hard case."
        accent="from-amber-600/20 to-zinc-900"
        cta="Enter Case A"
        onClick={() =>
          onLaunch({
            kind: "A",
            name: "Case A — 10% Trim",
            params: CASE_A.params,
            budget: CASE_A.budget,
            festivalName: "Aurora Fest 2025",
          })
        }
      />
      <CaseCard
        icon={<Flame className="h-5 w-5 text-red-400" />}
        title="Case B — The 30% Slash"
        tag="Official problem"
        budget={CASE_B.budget}
        cutPct={CASE_B.params.cutPct}
        desc="Anchor sponsor quits → budget ₹3.5L. Absorb the cancelled headliner, two dead venues, then re-cut everything to fit."
        accent="from-red-600/20 to-zinc-900"
        cta="Enter Case B"
        onClick={() =>
          onLaunch({
            kind: "B",
            name: "Case B — 30% Slash",
            params: CASE_B.params,
            budget: CASE_B.budget,
            festivalName: "Aurora Fest 2025",
          })
        }
      />
      <CustomCaseCard onLaunch={onLaunch} />
    </div>
  );
}

function CaseCard({
  icon,
  title,
  tag,
  desc,
  accent,
  cta,
  onClick,
  budget,
  cutPct,
}: {
  icon: React.ReactNode;
  title: string;
  tag: string;
  desc: string;
  accent: string;
  cta: string;
  onClick: () => void;
  budget: number;
  cutPct: number;
}) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-b ${accent} p-5 backdrop-blur`}
    >
      <div className="flex items-center justify-between">
        {icon}
        <span className="rounded-full border border-zinc-700 bg-zinc-900/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
          {tag}
        </span>
      </div>
      <h3 className="mt-3 text-lg font-bold text-zinc-100">{title}</h3>
      <p className="mt-2 min-h-[72px] text-[13px] leading-relaxed text-zinc-400">{localizeText(desc)}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-lg bg-zinc-900/70 p-2">
          <div className="font-mono text-sm font-bold text-zinc-100">{formatMoney(budget)}</div>
          <div className="text-[10px] tracking-wider text-zinc-500 uppercase">Budget</div>
        </div>
        <div className="rounded-lg bg-zinc-900/70 p-2">
          <div className="font-mono text-sm font-bold text-red-400">−{(cutPct * 100).toFixed(0)}%</div>
          <div className="text-[10px] tracking-wider text-zinc-500 uppercase">Sponsor cut</div>
        </div>
      </div>
      <Button
        onClick={onClick}
        className="mt-4 w-full border-zinc-700 bg-zinc-100 font-bold text-zinc-950 hover:bg-white"
      >
        {cta}
      </Button>
    </motion.div>
  );
}

function CustomCaseCard({ onLaunch }: { onLaunch: (p: LaunchPayload) => void }) {
  const [open, setOpen] = React.useState(false);
  const [festivalName, setFestivalName] = React.useState("Nimbus Fest 2025");
  const [budget, setBudget] = React.useState(500000);
  const [headlineId, setHeadlineId] = React.useState("E02");
  const [venueA, setVenueA] = React.useState("V3");
  const [venueB, setVenueB] = React.useState("V7");
  const [cutPct, setCutPct] = React.useState(0.3);

  const headlines = BASE_EVENTS.filter((e) => e.headline);
  const pct = Math.round(cutPct * 100);

  // the configure tour opens / closes the real panel through this event
  React.useEffect(() => {
    const h = (e: Event) => setOpen(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener("crisis:configure", h);
    return () => window.removeEventListener("crisis:configure", h);
  }, []);

  function launch() {
    if (venueA === venueB) {
      toast.error("Pick two different venues to close.");
      return;
    }
    onLaunch({
      kind: "custom",
      name: `Custom — ${festivalName} (${pct}% cut)`,
      params: { headlineId, closedVenueIds: [venueA, venueB], cutPct },
      budget,
      festivalName,
    });
    setOpen(false);
  }

  function surprise() {
    const h = BASE_EVENTS.filter((e) => e.headline);
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const vs = VENUES.map((v) => v.id);
    let a = pick(vs);
    let b = pick(vs);
    while (b === a) b = pick(vs);
    const pctS = (5 + Math.floor(Math.random() * 11) * 5) / 100; // 5–60%
    const budgetS = (200 + Math.floor(Math.random() * 17) * 50) * 1000; // ₹2L–₹10L
    onLaunch({
      kind: "custom",
      name: `Random Crisis — ${(pctS * 100).toFixed(0)}% cut`,
      params: { headlineId: pick(h).id, closedVenueIds: [a, b], cutPct: pctS },
      budget: budgetS,
      festivalName: "Chaos Fest 2025",
    });
    toast.success("🎲 Chaos rolled", {
      description: `${formatMoney(budgetS)} budget · ${(pctS * 100).toFixed(0)}% sponsor cut · random venues closed.`,
    });
    setOpen(false);
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      data-tour="custom-card"
      className="relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-b from-teal-600/15 to-zinc-900 p-5 backdrop-blur"
    >
      <div className="flex items-center justify-between">
        <SlidersHorizontal className="h-5 w-5 text-teal-300" />
        <span className="rounded-full border border-zinc-700 bg-zinc-900/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
          Your festival
        </span>
      </div>
      <h3 className="mt-3 text-lg font-bold text-zinc-100">Build Your Own Crisis</h3>
      <p className="mt-2 min-h-[72px] text-[13px] leading-relaxed text-zinc-400">
        Set the budget, choose which headliner&apos;s flight gets cancelled, which two venues flood,
        and how deep the sponsor cut bites. Fully dynamic — the engine adapts every cost.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          data-tour="configure-btn"
          variant="outline"
          onClick={() => {
            setOpen(true);
            // opened straight from the card (not via "Take a tour" → Configure my own case):
            // let the app know so it can still start the guided walkthrough.
            window.dispatchEvent(new Event("crisis:configure-opened-directly"));
          }}
          className="w-full border-teal-700/60 bg-teal-950/40 font-bold text-teal-200 hover:bg-teal-900/40"
        >
          <Sparkles className="mr-1.5 h-4 w-4" /> Configure
        </Button>
        <Button
          variant="outline"
          onClick={surprise}
          className="w-full border-zinc-700 bg-zinc-900 font-bold text-zinc-200 hover:bg-zinc-800"
        >
          <Dice5 className="mr-1.5 h-4 w-4" /> Surprise me
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="border-zinc-800 bg-zinc-950 sm:max-w-lg"
          onInteractOutside={(e) => {
            // clicks on the tour tooltip must not close the panel
            if ((e.target as HTMLElement | null)?.closest?.("[data-tour-ui]")) e.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-zinc-100">
              <Zap className="h-5 w-5 text-teal-300" /> Custom crisis parameters
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Every cost in the 30-activity plan scales with your budget, and all crisis
              consequences are computed live.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            <div data-tour="cfg-name" className="space-y-2">
              <Label className="text-zinc-300">Festival name</Label>
              <Input
                value={festivalName}
                onChange={(e) => setFestivalName(e.target.value)}
                className="border-zinc-800 bg-zinc-900 text-zinc-100"
              />
            </div>
            <div data-tour="cfg-budget" className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-zinc-300">Total budget</Label>
                <span className="font-mono text-sm font-bold text-teal-300">{formatMoney(budget)}</span>
              </div>
              <Slider
                min={100000}
                max={1000000}
                step={25000}
                value={[budget]}
                onValueChange={([v]) => setBudget(v)}
              />
              <p className="text-[11px] text-zinc-600">
                All 30 activity costs scale proportionally to this budget.
              </p>
            </div>
            <div data-tour="cfg-headliner" className="space-y-2">
              <Label className="text-zinc-300">Headliner whose speaker cancels</Label>
              <Select value={headlineId} onValueChange={setHeadlineId}>
                <SelectTrigger className="border-zinc-800 bg-zinc-900 text-zinc-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-zinc-800 bg-zinc-950">
                  {headlines.map((h) => (
                    <SelectItem key={h.id} value={h.id}>
                      {h.id} · {h.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div data-tour="cfg-venues" className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-zinc-300">Closed venue #1</Label>
                <Select value={venueA} onValueChange={setVenueA}>
                  <SelectTrigger className="border-zinc-800 bg-zinc-900 text-zinc-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-800 bg-zinc-950">
                    {VENUES.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.id} · {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-zinc-300">Closed venue #2</Label>
                <Select value={venueB} onValueChange={setVenueB}>
                  <SelectTrigger className="border-zinc-800 bg-zinc-900 text-zinc-100">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-800 bg-zinc-950">
                    {VENUES.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.id} · {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div data-tour="cfg-cut" className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-zinc-300">Sponsor cut</Label>
                <span className="font-mono text-sm font-bold text-red-400">
                  −{pct}% → {formatMoney(Math.round(budget * (1 - cutPct)))}
                </span>
              </div>
              <Slider
                min={5}
                max={60}
                step={5}
                value={[Math.round(cutPct * 100)]}
                onValueChange={([v]) => setCutPct(v / 100)}
              />
            </div>
            <Button
              data-tour="cfg-launch"
              onClick={launch}
              className="w-full bg-gradient-to-r from-teal-500 to-emerald-600 font-bold text-zinc-950 hover:from-teal-400 hover:to-emerald-500"
            >
              <Zap className="mr-2 h-4 w-4" /> Launch custom crisis
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
