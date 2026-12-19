"use client";

// Shown whenever a person resumes a saved run (after logging back in, or just re-opening it from
// their command history). Offers to replay the live case tour for that run, or to skip straight in.

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";
import type { CrisisRun } from "@/lib/crisis/types";

export function ResumePrompt({
  run,
  onGuide,
  onSkip,
}: {
  run: CrisisRun | null;
  onGuide: () => void;
  onSkip: () => void;
}) {
  return (
    <Dialog open={!!run} onOpenChange={(o) => { if (!o) onSkip(); }}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-sm">
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
            <Compass className="h-6 w-6 text-amber-400" />
          </div>
          <DialogTitle className="mt-2 text-lg font-bold text-zinc-100">Welcome back, commander</DialogTitle>
          <DialogDescription className="text-[13px] text-zinc-400">
            {run ? `Resuming "${run.name}".` : ""} Would you like me to guide you through this crisis
            again, or are you good to go?
          </DialogDescription>
        </DialogHeader>
        <div className="mt-1 flex w-full gap-2">
          <Button
            variant="outline"
            className="flex-1 border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            onClick={onSkip}
          >
            I&apos;m good, thanks
          </Button>
          <Button
            className="flex-[1.3] bg-gradient-to-r from-amber-500 to-orange-600 font-bold text-zinc-950"
            onClick={onGuide}
          >
            Guide me again
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
