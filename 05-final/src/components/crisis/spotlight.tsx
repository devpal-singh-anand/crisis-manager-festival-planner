"use client";

// Spotlight: dims the page, rings a REAL element (found by its data-tour id) and docks a tooltip next to it.
// The ring never blocks clicks, so the person can use the real UI while the tour talks.

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { VoiceSwitch } from "@/lib/crisis/speech";
import { localizeText } from "@/lib/crisis/currency";

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 8;

export function Spotlight({
  target,
  onFound,
  children,
}: {
  target: string | null;
  onFound?: (found: boolean) => void;
  children: React.ReactNode;
}) {
  const [box, setBox] = React.useState<Box | null>(null);
  const foundRef = React.useRef(false);
  const onFoundRef = React.useRef(onFound);
  React.useEffect(() => {
    onFoundRef.current = onFound;
  }, [onFound]);

  React.useEffect(() => {
    let raf = 0;
    let lastEl: Element | null = null;
    let last = "";
    const tick = () => {
      const el = target ? document.querySelector(`[data-tour="${target}"]`) : null;
      if (el) {
        if (el !== lastEl) {
          lastEl = el;
          el.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        const r = el.getBoundingClientRect();
        const key = `${Math.round(r.top)}|${Math.round(r.left)}|${Math.round(r.width)}|${Math.round(r.height)}`;
        if (key !== last) {
          last = key;
          setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
        }
        if (!foundRef.current) {
          foundRef.current = true;
          onFoundRef.current?.(true);
        }
      } else {
        lastEl = null;
        if (last !== "") {
          last = "";
          setBox(null);
        }
        if (foundRef.current) {
          foundRef.current = false;
          onFoundRef.current?.(false);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  if (typeof document === "undefined") return null;

  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const tipW = Math.min(vw - 16, 380);
  const tipStyle: React.CSSProperties = { width: tipW, pointerEvents: "auto" };
  if (box) {
    const left = Math.max(8, Math.min(box.left + box.width / 2 - tipW / 2, vw - tipW - 8));
    const tall = box.height > vh * 0.55;
    const below = box.top + box.height + PAD + 12 + 240 < vh;
    const above = box.top - PAD - 12 - 240 > 0;
    tipStyle.left = left;
    if (!tall && below) tipStyle.top = box.top + box.height + PAD + 12;
    else if (!tall && above) tipStyle.bottom = vh - box.top + PAD + 12;
    else tipStyle.bottom = 12;
  } else {
    tipStyle.left = Math.max(8, (vw - tipW) / 2);
    tipStyle.bottom = 12;
  }

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[110]" aria-live="polite">
      {box ? (
        <div
          className="fixed rounded-xl border-2 border-amber-400 transition-all duration-200"
          style={{
            top: box.top - PAD,
            left: box.left - PAD,
            width: box.width + PAD * 2,
            height: box.height + PAD * 2,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.6), 0 0 28px rgba(245,158,11,0.55)",
            pointerEvents: "none",
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-black/40" />
      )}
      <div className="fixed z-[120]" style={tipStyle} data-tour-ui>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** The tooltip card shared by the live tours. */
export function TipCard({
  badge,
  title,
  body,
  onClose,
  actions,
  hint,
}: {
  badge: string;
  title: string;
  body: string;
  onClose: () => void;
  actions?: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-amber-500/40 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur">
      <div className="flex items-start justify-between gap-2">
        <span className="rounded-full border border-amber-700/60 bg-amber-950/50 px-2 py-0.5 text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
          {badge}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="End tour"
          className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <h3 className="mt-2 text-[15px] font-bold text-zinc-100">{localizeText(title)}</h3>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-zinc-400">{localizeText(body)}</p>
      {hint && <p className="mt-2 text-[11px] font-medium text-amber-300/90">{localizeText(hint)}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <VoiceSwitch text={`${title}. ${body}`} />
        {actions && <div className="flex items-center gap-1.5">{actions}</div>}
      </div>
    </div>
  );
}

export function TipButton({
  children,
  onClick,
  primary = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-[12px] font-bold transition-colors ${
        primary
          ? "bg-gradient-to-r from-amber-500 to-orange-600 text-zinc-950 hover:from-amber-400"
          : "border border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
      }`}
    >
      {children}
    </button>
  );
}
