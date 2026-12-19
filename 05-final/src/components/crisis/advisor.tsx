"use client";

// Ops Advisor — 100% client-side, rule-based. No AI, no SDK, no API routes.
// Answers are computed deterministically from the live run state.

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, SendHorizonal } from "lucide-react";
import type { CrisisRun } from "@/lib/crisis/types";
import { formatINR } from "@/lib/crisis/data";
import { localizeText, useCurrency } from "@/lib/crisis/currency";
import { eventChoiceList, recommendChoices } from "@/lib/crisis/engine";

interface Msg {
  role: "user" | "ops";
  text: string;
}

const QUICK_ASKS = [
  "What should I cut first?",
  "How deep is my overspend?",
  "Where did my events move to?",
  "What's the cheapest save?",
];

export function AdvisorButton({ run }: { run: CrisisRun | null }) {
  useCurrency(); // re-render when the currency or rates change
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<Msg[]>([]);
  const [input, setInput] = React.useState("");

  function ask(q?: string) {
    const question = (q ?? input).trim();
    if (!question) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    const answer = answerQuestion(question, run);
    setMessages((m) => [...m, { role: "ops", text: answer }]);
  }

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-amber-700/60 bg-gradient-to-b from-amber-500 to-orange-600 text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.35)]"
        aria-label="Open the rule-based ops advisor"
        title="Ops Advisor (rule-based, no AI)"
      >
        <Compass className="h-6 w-6" />
      </motion.button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-zinc-100">
              <Compass className="h-5 w-5 text-amber-400" /> Ops Advisor
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              A deterministic, rule-based operations playbook. It reads your live budget,
              phase and programme — pure logic, zero AI.
            </DialogDescription>
          </DialogHeader>

          <div className="flex max-h-[50vh] min-h-[220px] flex-col gap-3 overflow-y-auto pr-1 custom-scroll">
            {messages.length === 0 && (
              <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 text-[12px] leading-relaxed text-zinc-500">
                Tap a question or type your own — the advisor reasons from the run&apos;s
                live numbers.
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_ASKS.map((q) => (
                    <button
                      key={q}
                      onClick={() => ask(q)}
                      className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-amber-300 transition-colors hover:bg-zinc-800"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <AnimatePresence initial={false}>
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`max-w-[85%] rounded-xl p-3 text-[13px] leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "ml-auto bg-amber-500/15 text-amber-100"
                      : "bg-zinc-900 border border-zinc-800 text-zinc-300"
                  }`}
                >
                  {localizeText(m.text)}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask();
                }
              }}
              placeholder="Ask about the crisis…"
              className="min-h-[44px] resize-none border-zinc-800 bg-zinc-900 text-zinc-100"
              rows={1}
            />
            <Button
              onClick={() => ask()}
              disabled={!input.trim()}
              className="bg-gradient-to-r from-amber-500 to-orange-600 font-bold text-zinc-950"
            >
              <SendHorizonal className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ---------------- rule-based answer engine (deterministic) ---------------- */

function answerQuestion(raw: string, run: CrisisRun | null): string {
  const q = raw.toLowerCase();

  if (!run) {
    return [
      "No run is loaded, so here are the standing orders:",
      "• Headliner cancels → prefer the student mega-showcase (8% of the fee, massive community upside).",
      "• Venues close → redistribute before you cut; relocation is only ₹1,200 per event.",
      "• Sponsor cut → run 'Recommended cuts' in Phase 3; it trims nice-to-haves first, then scales, and only cuts important events as a last resort.",
      "Launch a case and I'll reason off your live numbers.",
    ].join("\n");
  }

  const alive = run.scenario.events.filter(
    (e) => e.status === "active" || e.status === "moved" || e.status === "scaled",
  );
  const cut = run.scenario.events.filter((e) => e.status === "cut");
  const merged = run.scenario.events.filter((e) => e.status === "merged");
  const phase = run.state.phase;
  const spend = run.state.spend;
  const budget = run.state.budgetCurrent;
  const gap = spend - budget;

  const has = (...keys: string[]) => keys.some((k) => q.includes(k));

  // overspend / budget depth
  if (has("overspend", "over budget", "how deep", "gap", "ceiling", "how much left", "leftover", "remaining", "headroom")) {
    if (phase < 3) {
      return `Sponsor cut hasn't landed yet (you're in interruption ${phase === 1 ? "1" : "2"}). Current committed spend is ${formatINR(spend)} of the original ${formatINR(run.state.budgetOriginal)}. Interruption 3 will drop the ceiling to ${formatINR(Math.round(run.state.budgetOriginal * (1 - run.params.cutPct)))} — expect to find roughly ${formatINR(Math.max(0, Math.round(spend - run.state.budgetOriginal * (1 - run.params.cutPct))))} of savings at that point.`;
    }
    if (phase === 3) {
      return gap > 0
        ? `You're ${formatINR(gap)} over the ${formatINR(budget)} ceiling. Ranked savings: 1) scale events down 20% (keeps all content — the gauge shows exact rupees per event), 2) cut nice-to-have (P3) events — the cheapest first for granularity, 3) only then touch important (P2) events. Tap "Recommended cuts" and I'll pre-select the minimal set.`
        : `You're inside the ceiling with ${formatINR(-gap)} headroom. Utilization is ${((spend / budget) * 100).toFixed(1)}% — if you land above 90% you score max budget-efficiency points. Don't cut more unless the idle cash exceeds 15% of the budget.`;
    }
    return `Plan locked at ${formatINR(spend)} against ${formatINR(budget)} — utilization ${((spend / budget) * 100).toFixed(1)}%. Check the final report for your rubric breakdown.`;
  }

  // what to cut first
  if (has("cut first", "what should i cut", "safest to cut", "what to cut", "cut list", "recommend")) {
    const rec = recommendChoices(run);
    const cuts = Object.entries(rec).filter(([, v]) => v === "cut").length;
    const scales = Object.entries(rec).filter(([, v]) => v === "scale").length;
    const p3 = eventChoiceList(run).filter((e) => e.priority === 3).map((e) => `${e.name} (${formatINR(e.cost)})`);
    return [
      `Cut order is strict: P3 (nice-to-have) → scale-downs → P2 (important). Never touch P1.`,
      ``,
      `Cheapest P3 targets right now: ${p3.slice(0, 5).join(", ") || "none left"}.`,
      ``,
      `For your exact numbers, "Recommended cuts" would ${cuts > 0 ? `cut ${cuts} event${cuts === 1 ? "" : "s"}` : "cut nothing"}${scales > 0 ? ` and scale ${scales} down 20%` : ""} — that's the minimal feasible set for the ${formatINR(budget)} ceiling.`,
    ].join("\n");
  }

  // venue moves
  if (has("move", "relocate", "venue", "where did", "moved to", "closed")) {
    const moved = run.scenario.events.filter((e) => e.status === "moved");
    const closedNames = run.params.closedVenueIds
      .map((id) => run.scenario.venues.find((v) => v.id === id)?.name ?? id)
      .join(" & ");
    if (moved.length === 0) {
      return `Interruption 2 will seal ${closedNames}. Rule of thumb: relocation costs only ${formatINR(1200)} per event — always cheaper than losing content. If you must trim, cut P3 events in the closed venues first, then merge the two cheapest sessions (saves the smaller fee net of ${formatINR(1000)} logistics).`;
    }
    const dest = moved
      .map((e) => `${e.name} → ${run.scenario.venues.find((v) => v.id === e.venue)?.name ?? e.venue}`)
      .slice(0, 6);
    return `Sealed venues: ${closedNames}. ${moved.length} event${moved.length === 1 ? "" : "s"} relocated so far (₹1,200 logistics each, load-balanced into the least-crowded open venue):\n${dest.join("\n")}${moved.length > 6 ? `\n…+${moved.length - 6} more` : ""}`;
  }

  // merge vs move
  if (has("merge", "consolidat")) {
    return `Merging works when two affected sessions overlap in theme or audience: the pair folds into ONE session priced at the LARGER fee — you bank the smaller fee minus ${formatINR(1000)} merge logistics. Vs. relocating both (${formatINR(2400)}): merging wins when the smaller fee exceeds ${formatINR(3400)}. Merged content still counts half-credit toward completion score, so reserve merges for genuinely duplicate sessions.`;
  }

  // morale / headliner
  if (has("morale", "headline", "speaker", "star", "attendee", "buzz", "crowd")) {
    const h = run.scenario.events.find((e) => e.id === run.params.headlineId);
    const status =
      h?.status === "cut" ? "the slot is currently CANCELLED" : h ? `it's ${h.status} at ${formatINR(h.cost)}` : "unknown";
    return `Headliner check: ${status}. The student mega-showcase (8% of the original fee) is the strongest morale play — "our students are the stars" is a story, not a downgraded act. Replacement artists (55% of the fee) keep star power but drain cash before the sponsor cut even lands. Bare cancellation saves the most money but tanks buzz and adaptability points.`;
  }

  // sponsor
  if (has("sponsor", "cut%", "cut percentage", "funding", "money gone")) {
    return `Sponsor withdrawal is ${(run.params.cutPct * 100).toFixed(0)}%: ceiling drops from ${formatINR(run.state.budgetOriginal)} to ${formatINR(Math.round(run.state.budgetOriginal * (1 - run.params.cutPct)))}. That's a paper change until you re-book: every rupee of committed spend above the new ceiling must be cancelled or scaled. The engine blocks locking the plan while overspent, so the finished plan is always fundable.`;
  }

  // scale
  if (has("scale", "20%", "smaller version", "trim")) {
    return `Scaling an event down keeps the content and cuts its cost 20% — the best points-per-rupee move when you're close to the ceiling. Stack rank: scale first on your biggest-cost P2 events (20% of a big fee is many small fees), and only cancel when scaling alone can't close the gap. Every scaled event still counts fully toward the 30-point completion score.`;
  }

  // score
  if (has("score", "rubric", "grade", "points")) {
    return `Scoring: completion 30 pts (${alive.length} alive${merged.length ? ` + ${merged.length} merged at half credit` : ""} of 30), budget 20 pts (12 for staying under ceiling + 8 × utilization), resources 20 (relocations, merges, headline preserved, idle-cash penalty above 15%), adaptability 20 (quality of each interruption response + utilization), consistency 10 (no homeless events, funded plan, all three handled). Phase ${phase === 4 ? "report" : phase} — lock the plan to see the full breakdown.`;
  }

  // status fallback
  return `Status: interruption ${Math.min(phase, 3)}/3${phase === 4 ? " — plan locked" : ""}, spend ${formatINR(spend)} vs ceiling ${formatINR(budget)}, ${alive.length} activities alive, ${cut.length} cut${merged.length ? `, ${merged.length} merged` : ""}. Ask me about cuts, venues, merges, the headliner, scaling, or the rubric — the quick buttons up top cover the essentials.`;
}
