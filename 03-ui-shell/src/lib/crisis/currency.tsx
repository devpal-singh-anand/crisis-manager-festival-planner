"use client";

// Currency support. All amounts in the app are stored and computed in INR (the base).
// The dropdown only changes how they are DISPLAYED: shown = inr * rate(INR -> chosen).
// Rates are always applied to the INR base, never chained from a previously converted number.
//
// Rates: live from a free, key-less API (open.er-api.com, then frankfurter as a second source),
// cached in localStorage with a timestamp, with a built-in approximate table as a last resort.

import * as React from "react";

export const BASE = "INR";
const CODE_KEY = "crisis-currency";
const CACHE_KEY = "crisis-fx-cache-v1";
const CHANGE_EVENT = "crisis-currency-change";
const FRESH_MS = 6 * 60 * 60 * 1000; // refetch when the cache is older than 6 hours

// Used only when the network AND the cache are both unavailable. Approximate, and labelled as such.
const FALLBACK_RATES: Record<string, number> = {
  INR: 1,
  USD: 0.0104,
  EUR: 0.0089,
  GBP: 0.0078,
  AED: 0.0382,
  AUD: 0.0159,
  CAD: 0.0144,
  SGD: 0.0135,
  JPY: 1.6,
  CNY: 0.0746,
  CHF: 0.0083,
  SAR: 0.039,
  NZD: 0.0173,
  ZAR: 0.19,
};

type Source = "live" | "cache" | "fallback";

interface FxState {
  code: string;
  rates: Record<string, number>;
  asOf: string | null; // date of the rates, e.g. "2026-12-20"
  source: Source;
  loading: boolean;
}

let state: FxState = {
  code: BASE,
  rates: FALLBACK_RATES,
  asOf: null,
  source: "fallback",
  loading: false,
};
let started = false;
const listeners = new Set<() => void>();

function emit(next: Partial<FxState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CHANGE_EVENT));
}

function validCode(code: string): boolean {
  try {
    new Intl.NumberFormat("en", { style: "currency", currency: code });
    return /^[A-Z]{3}$/.test(code);
  } catch {
    return false;
  }
}

function cleanRates(raw: unknown): Record<string, number> | null {
  if (!raw || typeof raw !== "object") return null;
  const out: Record<string, number> = { INR: 1 };
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "number" && isFinite(v) && v > 0 && validCode(k)) out[k] = v;
  }
  return Object.keys(out).length > 3 ? out : null;
}

async function fetchJson(url: string, ms = 6000): Promise<unknown> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

async function fetchLive(): Promise<{ rates: Record<string, number>; asOf: string }> {
  // 1) open.er-api.com — ~160 currencies, no key
  try {
    const j = (await fetchJson("https://open.er-api.com/v6/latest/INR")) as {
      result?: string;
      rates?: unknown;
      time_last_update_unix?: number;
    };
    const rates = j.result === "success" ? cleanRates(j.rates) : null;
    if (rates) {
      const d = j.time_last_update_unix ? new Date(j.time_last_update_unix * 1000) : new Date();
      return { rates, asOf: d.toISOString().slice(0, 10) };
    }
  } catch {
    /* try the next source */
  }
  // 2) frankfurter — ~30 currencies, no key
  const j = (await fetchJson("https://api.frankfurter.dev/v1/latest?base=INR")) as {
    date?: string;
    rates?: unknown;
  };
  const rates = cleanRates(j.rates);
  if (!rates) throw new Error("No usable rates");
  return { rates, asOf: j.date ?? new Date().toISOString().slice(0, 10) };
}

function readCache(): { rates: Record<string, number>; asOf: string; fetchedAt: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw);
    const rates = cleanRates(j.rates);
    if (!rates || typeof j.asOf !== "string" || typeof j.fetchedAt !== "number") return null;
    return { rates, asOf: j.asOf, fetchedAt: j.fetchedAt };
  } catch {
    return null;
  }
}

async function refresh(force = false) {
  const cached = readCache();
  if (cached) {
    emit({ rates: { ...FALLBACK_RATES, ...cached.rates }, asOf: cached.asOf, source: "cache" });
    if (!force && Date.now() - cached.fetchedAt < FRESH_MS) return;
  }
  emit({ loading: true });
  try {
    const live = await fetchLive();
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ...live, fetchedAt: Date.now() }));
    } catch {
      /* storage may be blocked */
    }
    emit({ rates: live.rates, asOf: live.asOf, source: "live", loading: false });
  } catch {
    emit({ loading: false }); // keep whatever cache / fallback we already have
  }
}

/** Start once on the client: restore the saved choice, then load rates. */
function init() {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    const saved = localStorage.getItem(CODE_KEY);
    if (saved && validCode(saved)) state = { ...state, code: saved };
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
  void refresh();
}

export function setCurrency(code: string) {
  if (!validCode(code)) return;
  try {
    localStorage.setItem(CODE_KEY, code);
  } catch {
    /* ignore */
  }
  emit({ code });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
const getSnapshot = () => state;
const SERVER_STATE: FxState = { code: BASE, rates: FALLBACK_RATES, asOf: null, source: "fallback", loading: false };
const getServerSnapshot = () => SERVER_STATE;

/* ---------- conversion + formatting (pure given the current state) ---------- */

function rateFor(code: string): number {
  return state.rates[code] ?? FALLBACK_RATES[code] ?? 1;
}

/** INR -> currently selected currency. */
export function convert(inr: number): number {
  return state.code === BASE ? inr : inr * rateFor(state.code);
}

function fractionDigits(v: number, code: string): number {
  // Large amounts read better rounded; small ones need their decimals ($12.45, not $12).
  if (code === BASE) return 0;
  return Math.abs(v) >= 1000 ? 0 : new Intl.NumberFormat("en", { style: "currency", currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
}

/** Format an INR amount in the selected currency. INR keeps the Indian grouping: ₹1,00,000. */
export function formatMoney(inr: number): string {
  const code = state.code;
  const v = convert(inr);
  const locale = code === BASE ? "en-IN" : "en-US";
  const digits = fractionDigits(v, code);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v);
}

/** Same, but with the currency spelled out for speech: "1,040 US dollars". */
function formatSpoken(inr: number): string {
  const code = state.code;
  const v = convert(inr);
  const digits = fractionDigits(v, code);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    currencyDisplay: "name",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v);
}

export function currencySymbol(code = state.code): string {
  return (
    new Intl.NumberFormat("en-US", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" })
      .formatToParts(0)
      .find((p) => p.type === "currency")?.value ?? code
  );
}

/** Plural / singular currency name, e.g. "US dollars" / "US dollar". */
function currencyName(plural: boolean, code = state.code): string {
  const parts = new Intl.NumberFormat("en-US", { style: "currency", currency: code, currencyDisplay: "name" }).formatToParts(
    plural ? 2 : 1,
  );
  return parts.find((p) => p.type === "currency")?.value ?? code;
}

export function currencyLabel(code: string): string {
  try {
    const name = new Intl.DisplayNames(["en"], { type: "currency" }).of(code);
    return name && name !== code ? name : code;
  } catch {
    return code;
  }
}

const parseNum = (s: string) => Number(s.replace(/,/g, ""));

/**
 * Rewrite money wording inside a piece of text for the selected currency.
 * Text is authored in INR, so with INR selected it comes back unchanged.
 *  - "₹1,20,000" and "₹4.5L"        -> converted amount
 *  - {{w:1200|twelve hundred rupees}} -> INR words, or the converted amount
 *  - "rupees" / "rupee"              -> the selected currency's name
 * `spoken` spells the currency out for text-to-speech.
 */
export function localizeText(text: string, spoken = false): string {
  if (!text) return text;
  const fmt = spoken ? formatSpoken : formatMoney;
  if (state.code === BASE) {
    // Tokens still need resolving to their INR wording; everything else is already INR.
    const out = text.replace(/\{\{w:[\d.,]+\|([^}]*)\}\}/g, "$1");
    return spoken ? out.replace(/₹\s?/g, "rupees ") : out;
  }
  return text
    .replace(/\{\{w:([\d.,]+)\|[^}]*\}\}/g, (_, n) => fmt(parseNum(n)))
    .replace(/₹\s?(\d+(?:\.\d+)?)\s?L\b/g, (_, n) => fmt(parseFloat(n) * 100000))
    .replace(/₹\s?(\d[\d,]*(?:\.\d+)?)/g, (_, n) => fmt(parseNum(n)))
    .replace(/₹/g, spoken ? currencyName(true) : currencySymbol())
    .replace(/\brupees\b/gi, (m) => (m[0] === "R" ? cap(currencyName(true)) : currencyName(true)))
    .replace(/\brupee\b/gi, (m) => (m[0] === "R" ? cap(currencyName(false)) : currencyName(false)));
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- React ---------- */

/**
 * Subscribe a component to the selected currency. Call it in any component that shows money,
 * then use `fmt` / `L` from the returned object so it re-renders when the choice or rates change.
 */
export function useCurrency() {
  const s = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  React.useEffect(() => {
    init();
  }, []);
  return React.useMemo(
    () => ({
      code: s.code,
      asOf: s.asOf,
      source: s.source,
      loading: s.loading,
      rates: s.rates,
      symbol: currencySymbol(s.code),
      /** format an INR amount */
      fmt: (inr: number) => formatMoney(inr),
      /** localise authored text */
      L: (text: string) => localizeText(text),
      refresh: () => refresh(true),
    }),
    [s],
  );
}

/** Codes offered in the dropdown: whatever the API returned, INR first, then the common ones. */
export function currencyOptions(rates: Record<string, number>): string[] {
  const common = ["INR", "USD", "EUR", "GBP", "AED", "AUD", "CAD", "SGD", "JPY"];
  const all = Object.keys(rates).filter(validCode);
  const rest = all.filter((c) => !common.includes(c)).sort();
  return [...common.filter((c) => all.includes(c)), ...rest];
}
