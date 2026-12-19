"use client";

// Second step of the first-visit onboarding: right after the silent welcome popup is dismissed,
// ask the new person which currency they want every figure shown in. Only ever shown once, right
// after the auto welcome tour — never after the Quick intro / Take a tour buttons.

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Coins, Rocket } from "lucide-react";
import { currencyLabel, currencyOptions, setCurrency, useCurrency } from "@/lib/crisis/currency";

export const CURRENCY_PROMPT_SEEN_KEY = "crisis-command-currency-prompt-seen";

export function markCurrencyPromptSeen() {
  try {
    localStorage.setItem(CURRENCY_PROMPT_SEEN_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function hasSeenCurrencyPrompt(): boolean {
  try {
    return localStorage.getItem(CURRENCY_PROMPT_SEEN_KEY) === "1";
  } catch {
    return true; // private mode: don't keep nagging
  }
}

export function CurrencyTour({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { code, rates } = useCurrency();
  const options = React.useMemo(() => currencyOptions(rates), [rates]);

  function finish() {
    markCurrencyPromptSeen();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) markCurrencyPromptSeen(); onOpenChange(o); }}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-sm">
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900">
            <Coins className="h-6 w-6 text-amber-400" />
          </div>
          <DialogTitle className="mt-2 text-lg font-bold text-zinc-100">Pick your currency</DialogTitle>
          <DialogDescription className="text-[13px] text-zinc-400">
            Every budget and cost in the simulator is shown in whatever currency you choose here —
            pick whichever one matches where you are, or what you're used to. You can always change
            it later from the header.
          </DialogDescription>
        </DialogHeader>
        <Select value={code} onValueChange={setCurrency}>
          <SelectTrigger className="w-full border-zinc-800 bg-zinc-900 text-zinc-100">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72 border-zinc-800 bg-zinc-950 text-zinc-200">
            {options.map((c) => (
              <SelectItem key={c} value={c}>
                <span className="font-mono text-xs">{c}</span>
                <span className="ml-2 text-zinc-400">{currencyLabel(c)}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          className="mt-1 w-full bg-gradient-to-r from-amber-500 to-orange-600 font-bold text-zinc-950"
          onClick={finish}
        >
          <Rocket className="mr-1.5 h-4 w-4" /> Continue
        </Button>
      </DialogContent>
    </Dialog>
  );
}
