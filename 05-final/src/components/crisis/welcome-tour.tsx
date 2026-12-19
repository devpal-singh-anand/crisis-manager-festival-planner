"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Flame, Megaphone, Radio, Rocket, Scissors } from "lucide-react";
import { speak, speakAuto, stopSpeaking, VoiceSwitch } from "@/lib/crisis/speech";
import { localizeText } from "@/lib/crisis/currency";

const STEPS = [
  {
    icon: <Megaphone className="h-6 w-6 text-amber-400" />,
    title: "You are the fest's crisis manager",
    body: "5,000 attendees. 50 volunteers. 10 venues. 30 activities. ₹5,00,000. It's three days to opening night — and everything is about to go wrong, one interruption at a time.",
    say: "Hello, and welcome to Crisis Command. You are the crisis manager of a college festival: five thousand attendees, fifty volunteers, ten venues, thirty activities and {{w:500000|five lakh rupees}}. It is three days to opening night, and everything is about to go wrong, one interruption at a time.",
  },
  {
    icon: <Flame className="h-6 w-6 text-red-400" />,
    title: "Three interruptions, in order",
    body: "First the headliner cancels. Then two venues get sealed by safety inspectors. Then the anchor sponsor walks — Case A trims the budget 10%, a gentle warm-up. Case B guts it 30%, the official hard problem.",
    say: "Three interruptions hit, in order. First the headliner cancels. Then two venues get sealed by safety inspectors. Then the anchor sponsor walks. Case A trims your budget ten percent, a gentle warm-up. Case B cuts it thirty percent, the official hard problem.",
  },
  {
    icon: <Scissors className="h-6 w-6 text-teal-300" />,
    title: "Register → pick a case → take command",
    body: "Create a commander profile (it lives in YOUR browser's IndexedDB — every decision and run is saved per-user, survives refresh). Then launch Case A (the 10% warm-up), Case B (the 30% hard case), build a custom crisis, or roll random chaos. Finish with a fully explained, rubric-scored plan.",
    say: "Register a commander profile. It lives in your own browser, so every decision and run is saved for you and survives a refresh. Then launch Case A, Case B, build your own crisis, or roll a random one. You finish with a fully explained, scored plan. Press Take a tour to see the real console in action.",
  },
];

export const TOUR_SEEN_KEY = "crisis-command-tour-seen";

export function WelcomeTour({
  open,
  onOpenChange,
  narrate = false,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  narrate?: boolean;
}) {
  const [step, setStep] = React.useState(0);
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  // tracks whether we're still on the very first step of this time the dialog opened
  const freshOpenRef = React.useRef(true);

  // Quick intro (narrate=true) speaks the instant it opens. A first-visit auto-open waits until the page has
  // fully loaded, then one more second, and speaks on its own. If the browser blocks speech on a fresh page
  // (it does until the first click / tap / key press), the narration starts on the person's first interaction
  // anywhere on the page. Pressing Next/Back always speaks immediately.
  React.useEffect(() => {
    if (!open) {
      stopSpeaking();
      freshOpenRef.current = true;
      return;
    }
    if (freshOpenRef.current) {
      freshOpenRef.current = false;
      if (narrate) {
        speak(STEPS[step].say);
      } else {
        let timer: ReturnType<typeof setTimeout> | undefined;
        let cancelAuto = () => {};
        const start = () => {
          timer = setTimeout(() => {
            cancelAuto = speakAuto(STEPS[step].say);
          }, 1000);
        };
        if (document.readyState === "complete") start();
        else window.addEventListener("load", start, { once: true });
        return () => {
          window.removeEventListener("load", start);
          if (timer) clearTimeout(timer);
          cancelAuto();
        };
      }
    } else {
      speak(STEPS[step].say);
    }
  }, [open, narrate, step]);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) markSeen(); onOpenChange(o); }}>
      <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-md">
        <DialogHeader className="sr-only">
          <DialogTitle>Welcome tour</DialogTitle>
          <DialogDescription>Guided introduction</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center pt-2 text-center">
          <motion.div
            key={`icon-${step}`}
            initial={{ scale: 0.5, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 14 }}
            className="flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900"
          >
            {s.icon}
          </motion.div>
          <VoiceSwitch text={s.say} className="mt-3" />
          <h3 className="mt-3 text-lg font-bold text-zinc-100">{s.title}</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">{localizeText(s.body)}</p>
          <div className="mt-4 flex gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                aria-label={`Go to step ${i + 1}`}
                onClick={() => setStep(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? "w-6 bg-amber-400" : "w-1.5 bg-zinc-700"
                }`}
              />
            ))}
          </div>
          <div className="mt-5 flex w-full gap-2">
            <Button
              variant="outline"
              className="mt-0 flex-1 border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
              onClick={() => {
                markSeen();
                onOpenChange(false);
              }}
            >
              Skip
            </Button>
            <Button
              className="flex-[2] bg-gradient-to-r from-amber-500 to-orange-600 font-bold text-zinc-950"
              onClick={() => {
                if (last) {
                  markSeen();
                  onOpenChange(false);
                } else setStep(step + 1);
              }}
            >
              {last ? (
                <>
                  <Rocket className="mr-1.5 h-4 w-4" /> Pick my crisis
                </>
              ) : (
                "Next"
              )}
            </Button>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[10px] text-zinc-600">
            <Radio className="h-3 w-3" /> Klymb Hackathon · Problem 3: Crisis Manager
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function markSeen() {
  try {
    localStorage.setItem(TOUR_SEEN_KEY, "1");
  } catch {
    /* private mode */
  }
}
