"use client";

// Configure tour: scrolls to the real "Build Your Own Crisis" card, opens the real Configure panel and
// spotlights each real control in turn, narrating what it does.

import * as React from "react";
import { speak, stopSpeaking } from "@/lib/crisis/speech";
import { Spotlight, TipButton, TipCard } from "./spotlight";

interface Step {
  target: string;
  title: string;
  body: string;
  needsPanel?: boolean;
}

const STEPS: Step[] = [
  {
    target: "custom-card",
    title: "Build your own crisis",
    body: "This card lets you design a crisis from scratch: your budget, which headliner cancels, which two venues close, and how deep the sponsor cut bites. Surprise me rolls a random one instead.",
  },
  {
    target: "configure-btn",
    title: "Open the Configure panel",
    body: "Everything starts at the Configure button. Press Next and I will open the panel for you.",
  },
  {
    target: "cfg-name",
    title: "Festival name",
    body: "Give your festival a name. It appears on the console and in your saved run history.",
    needsPanel: true,
  },
  {
    target: "cfg-budget",
    title: "Total budget",
    body: "Drag this slider to set the total budget, from {{w:100000|one lakh}} to {{w:1000000|ten lakh rupees}}. All thirty activity costs scale in proportion, so the plan always adds up to your budget.",
    needsPanel: true,
  },
  {
    target: "cfg-headliner",
    title: "The headliner who cancels",
    body: "Choose which headline act drops out. That is interruption one. Bigger acts hurt more, because their slot is worth more of the budget.",
    needsPanel: true,
  },
  {
    target: "cfg-venues",
    title: "The two closed venues",
    body: "Choose the two venues the safety inspector seals. That is interruption two. Everything scheduled there must be moved, merged or cut. Pick two different venues.",
    needsPanel: true,
  },
  {
    target: "cfg-cut",
    title: "Sponsor cut",
    body: "Set how much funding the anchor sponsor pulls, from five to sixty percent. This line shows your new ceiling in rupees. That is interruption three.",
    needsPanel: true,
  },
  {
    target: "cfg-launch",
    title: "Launch it",
    body: "When you are happy, press Launch custom crisis. I will keep guiding you on the real console, where you set the replacement price and decide every affected activity yourself. Pressing Surprise me works the same way.",
    needsPanel: true,
  },
];

function setPanel(open: boolean) {
  window.dispatchEvent(new CustomEvent("crisis:configure", { detail: open }));
}

// onEnd(true) when the person finished the walkthrough, onEnd(false) when they closed it early
export function ConfigureTour({ onEnd }: { onEnd: (completed: boolean) => void }) {
  const [idx, setIdx] = React.useState(0);
  const [found, setFound] = React.useState(true);
  const step = STEPS[idx];
  const last = idx === STEPS.length - 1;
  const text = `${step.title}. ${step.body}`;

  React.useEffect(() => {
    setPanel(false);
    return () => stopSpeaking();
  }, []);
  React.useEffect(() => {
    speak(text);
  }, [text]);

  const go = (n: number) => {
    const next = STEPS[n];
    if (next.needsPanel) setPanel(true);
    else setPanel(false);
    setIdx(n);
  };

  const finish = (completed: boolean) => {
    stopSpeaking();
    onEnd(completed);
  };

  return (
    <Spotlight target={step.target} onFound={setFound}>
      <TipCard
        badge={`Configure tour · ${idx + 1} of ${STEPS.length}`}
        title={step.title}
        body={step.body}
        hint={!found && step.needsPanel ? "The panel is closed. Press Reopen panel to continue." : undefined}
        onClose={() => finish(false)}
        actions={
          <>
            {!found && step.needsPanel && <TipButton onClick={() => setPanel(true)}>Reopen panel</TipButton>}
            {idx > 0 && <TipButton onClick={() => go(idx - 1)}>Back</TipButton>}
            <TipButton primary onClick={() => (last ? finish(true) : go(idx + 1))}>
              {last ? "Finish" : "Next"}
            </TipButton>
          </>
        }
      />
    </Spotlight>
  );
}
