"use client";

// Narration engine shared by the three tours and the "?" test-voice button.
// Uses the browser's built-in speechSynthesis voices (Chrome's Google voices where available):
// no audio files, no API. The female/male choice and the mute switch are saved and shared.

import * as React from "react";
import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import { localizeText } from "./currency";

export type VoiceGender = "female" | "male";

const GENDER_KEY = "crisis-voice-gender";
const MUTE_KEY = "crisis-voice-muted";
const CHANGE_EVENT = "crisis-voice-change";

// Browsers expose no gender field, so voices are matched by the names Chrome and the OS ship with.
// Female is tested first, so "Google UK English Female" never falls into the male pattern.
const FEMALE_RE =
  /female|woman|zira|hazel|susan|heera|veena|samantha|karen|moira|tessa|fiona|victoria|aria|jenny|google us english|google हिन्दी|google hindi/i;
const MALE_RE = /(?<![a-z])male|david|mark|ravi|rishi|james|george|daniel|alex|fred|richard|guy|sean/i;
const FALLBACK_PITCH: Record<VoiceGender, number> = { female: 1.15, male: 0.8 };

function langRank(lang: string): number {
  const l = lang.replace("_", "-").toLowerCase();
  if (l === "en-in") return 0;
  if (l === "en-us") return 1;
  if (l === "en-gb") return 2;
  if (l.startsWith("en")) return 3;
  return 9;
}

export function pickVoice(voices: SpeechSynthesisVoice[], gender: VoiceGender): SpeechSynthesisVoice | null {
  const matches = voices.filter((v) =>
    gender === "female" ? FEMALE_RE.test(v.name) : MALE_RE.test(v.name) && !FEMALE_RE.test(v.name),
  );
  if (!matches.length) return null;
  return [...matches].sort((a, b) => {
    const g = Number(/^google/i.test(b.name)) - Number(/^google/i.test(a.name)); // Chrome's own voices first
    return g !== 0 ? g : langRank(a.lang) - langRank(b.lang);
  })[0];
}

function chunk(text: string, max = 180): string[] {
  // Chrome cuts long utterances off after ~15 s, so speak sentence by sentence.
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?\n]+[.!?]?/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (const s of sentences.map((x) => x.trim()).filter(Boolean)) {
    if ((cur + " " + s).trim().length > max && cur) {
      out.push(cur);
      cur = s;
    } else cur = (cur + " " + s).trim();
  }
  if (cur) out.push(cur);
  return out;
}

/** Make money figures and symbols read naturally, in the selected currency. */
function speakable(text: string): string {
  return localizeText(text, true).replace(/[•→—–]/g, ",").replace(/\s+/g, " ").trim();
}

/* ---------- saved settings (external store) ---------- */

function readGender(): VoiceGender {
  try {
    return localStorage.getItem(GENDER_KEY) === "male" ? "male" : "female";
  } catch {
    return "female";
  }
}
function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}
function subscribe(cb: () => void) {
  window.addEventListener(CHANGE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CHANGE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
export function setGender(g: VoiceGender) {
  try {
    localStorage.setItem(GENDER_KEY, g);
  } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
export function setMuted(m: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, m ? "1" : "0");
  } catch {}
  if (m) stopSpeaking();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}
export function useVoiceGender(): VoiceGender {
  return React.useSyncExternalStore(subscribe, readGender, () => "female");
}
export function useVoiceMuted(): boolean {
  return React.useSyncExternalStore(subscribe, readMuted, () => false);
}

/* ---------- speaking ---------- */

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
}

/** Speak `text` with the saved (or given) gender. Cancels whatever is playing. `force` ignores mute. */
export function speak(
  text: string,
  opts: { gender?: VoiceGender; force?: boolean; onBlocked?: () => void } = {},
) {
  if (!speechSupported()) return;
  if (!opts.force && readMuted()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const gender = opts.gender ?? readGender();
  const voice = pickVoice(synth.getVoices(), gender);
  let first = true;
  for (const part of chunk(speakable(text))) {
    const u = new SpeechSynthesisUtterance(part);
    if (first && opts.onBlocked) {
      // browsers refuse speech on a fresh page until the person has clicked / tapped / typed once
      u.onerror = (ev) => {
        if (ev.error === "not-allowed") opts.onBlocked?.();
      };
    }
    first = false;
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else {
      u.lang = "en-IN";
      u.pitch = FALLBACK_PITCH[gender];
    }
    synth.speak(u);
  }
}

/**
 * Speak without needing a click. If the browser blocks it (no user activation yet, e.g. right after a page
 * load), wait and speak on the person's very first click, tap or key press anywhere on the page instead.
 * Returns a cancel function (call it from an effect cleanup).
 */
export function speakAuto(text: string): () => void {
  if (!speechSupported() || readMuted()) return () => {};
  const synth = window.speechSynthesis;
  let cancelled = false;
  let armed = false;
  let disarm = () => {};
  const arm = () => {
    if (cancelled || armed) return;
    armed = true;
    const events = ["pointerdown", "keydown", "touchend"] as const;
    const go = (e: Event) => {
      if (e.type === "keydown" && (e as KeyboardEvent).key === "Escape") return; // Esc is not an activation
      disarm();
      if (!cancelled) speak(text);
    };
    events.forEach((ev) => document.addEventListener(ev, go, true));
    disarm = () => events.forEach((ev) => document.removeEventListener(ev, go, true));
  };
  speak(text, { onBlocked: arm });
  // some browsers drop the request silently instead of raising an error
  const check = setTimeout(() => {
    if (!cancelled && !synth.speaking && !synth.pending) arm();
  }, 500);
  return () => {
    cancelled = true;
    clearTimeout(check);
    disarm();
  };
}

export function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = React.useState<SpeechSynthesisVoice[]>([]);
  React.useEffect(() => {
    if (!speechSupported()) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load); // Chrome loads voices asynchronously
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);
  return voices;
}

/* ---------- UI ---------- */

/** Female / Male switch, mute and replay. `text` is what replay (and a gender change) speaks again. */
export function VoiceSwitch({ text, className = "" }: { text: string; className?: string }) {
  const gender = useVoiceGender();
  const muted = useVoiceMuted();
  const supported = React.useSyncExternalStore(() => () => {}, speechSupported, () => true);
  if (!supported) return null;

  return (
    <div className={`flex items-center gap-1.5 ${className}`} data-tour-ui>
      <div className="flex overflow-hidden rounded-full border border-zinc-700 text-[11px]" role="group" aria-label="Voice">
        {(["female", "male"] as const).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => {
              setGender(g);
              speak(text, { gender: g });
            }}
            aria-pressed={gender === g}
            className={`px-2 py-1 capitalize transition-colors ${
              gender === g ? "bg-amber-500 font-semibold text-zinc-950" : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            }`}
          >
            {g}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          if (muted) {
            setMuted(false);
            speak(text);
          } else setMuted(true);
        }}
        aria-label={muted ? "Unmute narration" : "Mute narration"}
        className="rounded-full border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800"
      >
        {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      </button>
      <button
        type="button"
        onClick={() => speak(text, { force: true })}
        aria-label="Replay this step"
        className="rounded-full border border-zinc-700 bg-zinc-900 p-1.5 text-amber-300 transition-colors hover:bg-zinc-800"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/** The "?" button in the header. It only tests voices: pick Female or Male, hear it, and it becomes the default. */
export function TestVoiceButton() {
  const [open, setOpen] = React.useState(false);
  const gender = useVoiceGender();
  const voices = useVoices();
  const ref = React.useRef<HTMLDivElement>(null);
  const playedRef = React.useRef(false); // only cancel speech that this popup started, never a tour's voice

  // closing the popup (outside click, Esc, the ? button) also silences the sample
  const close = React.useCallback(() => {
    setOpen(false);
    if (playedRef.current) {
      playedRef.current = false;
      stopSpeaking();
    }
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const test = (g: VoiceGender) => {
    setGender(g);
    playedRef.current = true;
    speak(
      g === "female"
        ? "Hello commander. This is the female voice. I will guide your tours."
        : "Hello commander. This is the male voice. I will guide your tours.",
      { gender: g, force: true },
    );
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-label="Test voice"
        title="Test voice"
        className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-bold text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-amber-300"
      >
        ?
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-zinc-800 bg-zinc-950 p-3 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-bold tracking-[0.2em] text-zinc-400 uppercase">Test voice</div>
            <button
              type="button"
              onClick={() => {
                playedRef.current = false;
                stopSpeaking();
              }}
              className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-zinc-300 hover:bg-zinc-800"
            >
              Stop
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(["female", "male"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => test(g)}
                aria-pressed={gender === g}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[12px] font-semibold capitalize transition-colors ${
                  gender === g
                    ? "border-amber-500 bg-amber-500/15 text-amber-300"
                    : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" /> {g}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
            {pickVoice(voices, gender)
              ? `Using: ${pickVoice(voices, gender)!.name}`
              : "No matching system voice found — using the default voice, pitch-shifted."}
          </p>
        </div>
      )}
    </div>
  );
}
