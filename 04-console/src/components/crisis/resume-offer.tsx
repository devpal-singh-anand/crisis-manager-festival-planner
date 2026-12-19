"use client";

// Shown right after a person signs in (or reloads while signed in) and has an unfinished crisis, and when they
// press Enter Case A / Case B while an unfinished run of that case already exists.

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { History } from "lucide-react";
import type { CrisisRun } from "@/lib/crisis/types";
import { formatMoney } from "@/lib/crisis/currency";

export type OfferMode = "login" | "launch";

export function ResumeOffer({
  run,
  mode,
  onResume,
  onFresh,
  onClose,
}: {
  run: CrisisRun | null;
  mode: OfferMode;
  onResume: () => void;
  onFresh: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!run} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-sm">
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
            <History className="h-6 w-6 text-amber-400" />
          </div>
          <DialogTitle className="mt-2 text-lg font-bold text-zinc-100">
            {mode === "login" ? "Welcome back, commander" : "Unfinished crisis found"}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-zinc-400">
            {run ? (
              <>
                <span className="font-semibold text-zinc-200">{run.name}</span> is stopped at interruption{" "}
                {run.state.phase} of 3 (spend {formatMoney(run.state.spend)}).{" "}
                {mode === "login" ? "Do you want to resume where you left off?" : "Resume it, or start fresh?"}
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>
        <div className="flex w-full flex-col gap-2">
          <Button className="bg-gradient-to-r from-amber-500 to-orange-600 font-bold text-zinc-950" onClick={onResume}>
            Resume
          </Button>
          <Button
            variant="outline"
            className="border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            onClick={mode === "login" ? onClose : onFresh}
          >
            {mode === "login" ? "Not now" : "Start fresh instead"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
