"use client";

import * as React from "react";
import { Coins } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { currencyLabel, currencyOptions, setCurrency, useCurrency } from "@/lib/crisis/currency";

/** Header dropdown. Amounts are stored in INR; this only changes how they are shown. */
export function CurrencyPicker() {
  const { code, rates, asOf, source, loading, symbol } = useCurrency();
  const options = React.useMemo(() => currencyOptions(rates), [rates]);
  const note =
    source === "live"
      ? `Live rates as of ${asOf}`
      : source === "cache"
        ? `Saved rates as of ${asOf}${loading ? " (updating…)" : ""}`
        : "Approximate offline rates";

  return (
    <div className="flex items-center gap-1.5" data-tour-ui>
      <Select value={code} onValueChange={setCurrency}>
        <SelectTrigger
          size="sm"
          aria-label="Currency"
          title={note}
          data-testid="currency-select"
          className="h-8 w-[112px] border-zinc-800 bg-zinc-900 text-zinc-200"
        >
          <Coins className="h-3.5 w-3.5 text-amber-400" />
          <SelectValue>{code}</SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-72 border-zinc-800 bg-zinc-950 text-zinc-200">
          {options.map((c) => (
            <SelectItem key={c} value={c} data-testid={`currency-${c}`}>
              <span className="font-mono text-xs">{c}</span>
              <span className="ml-2 text-zinc-400">{currencyLabel(c)}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="hidden text-[10px] text-zinc-500 lg:inline" data-testid="rate-note">
        {symbol} · {note}
      </span>
    </div>
  );
}
