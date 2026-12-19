"use client";

// Live case tour: walks the REAL console. It spotlights the actual timeline, decision cards, budget gauge and
// buttons, narrates each stage, and moves on by itself when the person makes a decision.

import * as React from "react";
import type { CrisisRun } from "@/lib/crisis/types";
import { formatINR } from "@/lib/crisis/data";
import { scoreRun, eventsInClosedVenues } from "@/lib/crisis/engine";
import { speak, stopSpeaking } from "@/lib/crisis/speech";
import { Spotlight, TipButton, TipCard } from "./spotlight";

interface Step {
  key: string;
  target: string;
  title: string;
  body: string;
  hint?: string;
  next?: string; // label of the Next button, when the step advances with a click
}

// Case A and Case B use buildFixedSteps: hardcoded narration for the three fixed option cards.
// Custom crises use buildSteps below, which swaps in the dynamic interruption 1 and 2 screens.
function buildSteps(run: CrisisRun): Record<number, Step[]> {
  const steps = buildFixedSteps(run);
  if (run.kind !== "custom") return steps;
  const headliner = run.scenario.events.find((e) => e.id === run.params.headlineId);
  const venues = run.params.closedVenueIds.map((id) => run.scenario.venues.find((v) => v.id === id)?.name ?? id);
  const homeless = eventsInClosedVenues(run).length;
  return {
    ...steps,
    1: [
      steps[1][0],
      {
        key: "c1a",
        target: "p1-price",
        title: "Interruption 1 of 3: you set the price",
        body: `${headliner ? headliner.name : "The headliner"} has cancelled, and that slot was worth ${formatINR(headliner?.baseCost ?? 0)}. In your own crisis there are no fixed options. Tap a preset or drag the slider to any price from zero up to the full fee. Zero cancels the slot, a small price turns it into a student showcase, and anything bigger books a replacement act.`,
        next: "Next",
      },
      {
        key: "c1b",
        target: "p1-lock",
        title: "Lock your price",
        body: "The line above this button shows exactly what the choice saves or costs, and what your committed spend becomes. When you are happy with it, lock it in.",
        hint: "The tour moves on when you decide.",
      },
    ],
    2: [
      {
        key: "c2a",
        target: "p2-rows",
        title: "Interruption 2 of 3: decide each activity",
        body: `The safety inspector has sealed ${venues[0]} and ${venues[1]}, which leaves ${homeless} activities homeless. Each one gets its own decision. Move it to an open venue that you choose, merge it into another event, or cut it. The cost of every choice appears under its row.`,
        next: "Next",
      },
      {
        key: "c2b",
        target: "p2-autofill",
        title: "A quick start",
        body: "Not sure where to begin? Auto-fill moves every homeless activity to the quietest open venue. Then change any row you want, for example to cut a nice-to-have or merge two similar sessions.",
        next: "Next",
      },
      {
        key: "c2c",
        target: "p2-lock",
        title: "Lock the venue plan",
        body: "A move costs {{w:1200|twelve hundred rupees}}. A merge saves the smaller of the two fees, minus {{w:1000|one thousand rupees}} of logistics, and an event can absorb only one merge. A cut saves its full cost. This button unlocks once every activity has a decision and the summary shows no warnings.",
        hint: "The tour moves on when you decide.",
      },
    ],
  };
}

function buildFixedSteps(run: CrisisRun): Record<number, Step[]> {
  const cut = Math.round(run.params.cutPct * 100);
  const ceiling = formatINR(Math.round(run.state.budgetOriginal * (1 - run.params.cutPct)));
  const label = run.kind === "A" ? "Case A" : run.kind === "B" ? "Case B" : "this case";
  const flavour = run.kind === "A" ? "the gentle warm-up" : run.kind === "B" ? "the official hard problem" : "your custom crisis";
  const headliner = run.scenario.events.find((e) => e.id === run.params.headlineId);
  const venues = run.params.closedVenueIds.map((id) => run.scenario.venues.find((v) => v.id === id)?.name ?? id);
  const score = run.state.phase === 4 ? scoreRun(run) : null;

  return {
    1: [
      {
        key: "intro",
        target: "timeline",
        title: "Your timeline",
        body: `Welcome to ${label}, ${flavour}. This bar is your timeline: first the headliner cancels, then two venues close, then the sponsor cuts ${cut} percent and your ceiling drops to ${ceiling}. Press Next to begin.`,
        next: "Start interruption 1",
      },
      {
        key: "p1",
        target: "crisis-card",
        title: "Interruption 1 of 3",
        body: `${headliner ? headliner.name : "The headliner"} has cancelled. These are your three options. Each card shows exactly what it saves or costs, in rupees. Read them, then click one to lock it in.`,
        hint: "The tour moves on when you decide.",
      },
    ],
    2: [
      {
        key: "p2",
        target: "crisis-card",
        title: "Interruption 2 of 3",
        body: `The safety inspector has sealed ${venues[0]} and ${venues[1]}. The activities held there have nowhere to go. You can move them, merge them, or cut them, and every option has a price. Pick one.`,
        hint: "The tour moves on when you decide.",
      },
    ],
    3: [
      {
        key: "p3a",
        target: "surgery-gauge",
        title: "Interruption 3 of 3: the sponsor cut",
        body: `The anchor sponsor withdraws ${cut} percent. Your ceiling is now ${ceiling}. This gauge compares live spend with that ceiling, and it moves as you change any activity.`,
        next: "Next",
      },
      {
        key: "p3b",
        target: "recommended-cuts",
        title: "Budget surgery",
        body: "Below, every activity can be kept, scaled down twenty percent, or cut. Not sure where to start? Apply recommended cuts. It trims nice-to-haves first, then scales, and only cuts important events as a last resort. You can still change anything afterwards.",
        next: "Next",
      },
      {
        key: "p3c",
        target: "lock-plan",
        title: "Lock the plan",
        body: "When the gauge says you fit, this button unlocks. Lock the plan to resolve the final interruption and get your score.",
        hint: "Lock the plan to finish the tour.",
      },
    ],
    4: [
      {
        key: "p4",
        target: "report",
        title: "Festival stabilised",
        body: score
          ? `All three interruptions are resolved. You spent ${formatINR(run.state.spend)} against a ceiling of ${formatINR(run.state.budgetCurrent)}, and scored ${score.total} out of 100. Scroll down for the full report with the rubric breakdown, the venue map and the change log.`
          : "All three interruptions are resolved. Scroll down for the full report.",
        next: "Finish tour",
      },
    ],
  };
}

export function CaseTour({ run, onEnd }: { run: CrisisRun; onEnd: () => void }) {
  const phase = run.state.phase;
  const [cursor, setCursor] = React.useState<{ phase: number; sub: number }>({ phase, sub: 0 });
  const steps = buildSteps(run)[phase] ?? [];
  const sub = cursor.phase === phase ? Math.min(cursor.sub, steps.length - 1) : 0;
  const step = steps[sub];
  const stepKey = step?.key;
  const stepText = step ? `${step.title}. ${step.body}` : "";

  React.useEffect(() => {
    if (stepKey) speak(stepText);
  }, [stepKey, stepText]);
  React.useEffect(() => () => stopSpeaking(), []);

  if (!step) return null;
  const total = Object.values(buildSteps(run)).reduce((n, s) => n + s.length, 0);
  const index =
    Object.entries(buildSteps(run))
      .filter(([p]) => Number(p) < phase)
      .reduce((n, [, s]) => n + s.length, 0) +
    sub +
    1;

  const finish = () => {
    stopSpeaking();
    onEnd();
  };

  return (
    <Spotlight target={step.target}>
      <TipCard
        badge={`Tour · step ${index} of ${total}`}
        title={step.title}
        body={step.body}
        hint={step.hint}
        onClose={finish}
        actions={
          step.next ? (
            <TipButton
              primary
              onClick={() => (phase === 4 ? finish() : setCursor({ phase, sub: sub + 1 }))}
            >
              {step.next}
            </TipButton>
          ) : undefined
        }
      />
    </Spotlight>
  );
}
