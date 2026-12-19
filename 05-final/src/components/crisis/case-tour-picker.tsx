"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Flame, Scissors } from "lucide-react";
import { CASE_A, CASE_B } from "@/lib/crisis/data";
import { speak, stopSpeaking, VoiceSwitch } from "@/lib/crisis/speech";
import { formatMoney } from "@/lib/crisis/currency";

const SAY =
  "Which case would you like to tour, commander? Case A is the ten percent trim, the gentle warm-up. Case B is the thirty percent slash, the official hard problem. Pick one. If you are not registered yet, I will take you to registration first, then start the tour.";

export function CaseTourPicker({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onPick: (kind: "A" | "B") => void;
}) {
  React.useEffect(() => {
    if (open) speak(SAY);
    else stopSpeaking();
  }, [open]);

  const cards = [
    {
      kind: "A" as const,
      icon: <Scissors className="h-5 w-5 text-amber-400" />,
      title: "Case A",
      sub: "The 10% Trim · warm-up",
      ceiling: formatMoney(Math.round(CASE_A.budget * (1 - CASE_A.params.cutPct))),
      tone: "border-amber-800/60 hover:border-amber-500",
    },
    {
      kind: "B" as const,
      icon: <Flame className="h-5 w-5 text-red-400" />,
      title: "Case B",
      sub: "The 30% Slash · official problem",
      ceiling: formatMoney(Math.round(CASE_B.budget * (1 - CASE_B.params.cutPct))),
      tone: "border-red-800/60 hover:border-red-500",
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">Which case do you want to tour?</DialogTitle>
          <DialogDescription className="text-zinc-400">
            Pick one. If you are not registered yet, you will register first and the tour starts right after.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {cards.map((c) => (
            <button
              key={c.kind}
              type="button"
              onClick={() => onPick(c.kind)}
              className={`flex flex-col items-start rounded-xl border bg-zinc-900/60 p-4 text-left transition-colors ${c.tone}`}
            >
              {c.icon}
              <div className="mt-2 text-base font-bold text-zinc-100">{c.title}</div>
              <div className="text-[11px] text-zinc-400">{c.sub}</div>
              <div className="mt-2 font-mono text-[11px] text-zinc-500">ceiling {c.ceiling}</div>
            </button>
          ))}
        </div>
        <VoiceSwitch text={SAY} />
      </DialogContent>
    </Dialog>
  );
}
