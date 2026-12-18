// Crisis Manager — festival dataset & demo cases
// Base festival: 5,000 attendees · 50 volunteers · 10 venues · 30 activities · ₹5,00,000 budget
// The 30 event costs sum to exactly ₹5,00,000 (verified).

import type { FestEvent, Scenario, Venue, Priority, CaseKind, CrisisParams } from "./types";

export const VENUES: Venue[] = [
  { id: "V1", name: "Main Auditorium", type: "auditorium", capacity: 1500 },
  { id: "V2", name: "Music Hall", type: "auditorium", capacity: 600 },
  { id: "V3", name: "Seminar Block A", type: "indoor", capacity: 200 },
  { id: "V4", name: "Innovation Lab", type: "indoor", capacity: 300 },
  { id: "V5", name: "Open-Air Stage", type: "outdoor", capacity: 1200 },
  { id: "V6", name: "Recreation Centre", type: "indoor", capacity: 400 },
  { id: "V7", name: "Studio Pavilion", type: "indoor", capacity: 250 },
  { id: "V8", name: "Food Court", type: "outdoor", capacity: 800 },
  { id: "V9", name: "Sports Ground", type: "outdoor", capacity: 2000 },
  { id: "V10", name: "Exhibition Hall", type: "indoor", capacity: 500 },
];

const E = (
  id: string,
  name: string,
  category: string,
  venue: string,
  day: 1 | 2 | 3,
  cost: number,
  priority: Priority,
  headline = false,
): FestEvent => ({
  id,
  name,
  category,
  venue,
  day,
  cost,
  baseCost: cost,
  priority,
  headline,
  status: "active",
});

export const BASE_EVENTS: FestEvent[] = [
  E("E01", "Inauguration Ceremony", "ceremony", "V1", 1, 16000, 1),
  E("E02", "Celebrity Keynote Concert", "music", "V1", 2, 85000, 1, true),
  E("E03", "EDM Night", "music", "V1", 3, 45000, 1, true),
  E("E04", "Classical Music Evening", "music", "V2", 2, 12000, 3),
  E("E05", "Battle of Bands", "music", "V2", 3, 20000, 2),
  E("E06", "Photography Workshop", "workshop", "V3", 1, 10000, 3),
  E("E07", "AI & ML Workshop", "workshop", "V3", 2, 15000, 2),
  E("E08", "24-Hour Hackathon", "tech", "V4", 1, 28000, 1),
  E("E09", "Robo Wars", "tech", "V4", 2, 22000, 2),
  E("E10", "Coding Contest", "tech", "V4", 1, 10000, 2),
  E("E11", "Campus Treasure Hunt", "games", "V9", 2, 6000, 3),
  E("E12", "Fashion Show", "cultural", "V5", 2, 22000, 2),
  E("E13", "Dance Battle", "cultural", "V5", 3, 18000, 2),
  E("E14", "Street Play & Drama", "cultural", "V5", 1, 12000, 3),
  E("E15", "Standup Comedy Night", "cultural", "V6", 2, 16000, 2),
  E("E16", "Open Mic", "cultural", "V6", 3, 6000, 3),
  E("E17", "E-Sports Tournament", "games", "V6", 1, 18000, 2),
  E("E18", "VR Experience Zone", "tech", "V7", 2, 20000, 2),
  E("E19", "Origami & Craft Workshop", "workshop", "V7", 1, 8000, 3),
  E("E20", "Poetry Slam", "cultural", "V7", 3, 5000, 3),
  E("E21", "Food Festival Stalls", "food", "V8", 1, 15000, 1),
  E("E22", "Cooking Contest", "food", "V8", 2, 10000, 3),
  E("E23", "Tug of War", "sports", "V9", 1, 3000, 3),
  E("E24", "3 km Fun Run", "sports", "V9", 2, 10000, 2),
  E("E25", "Cricket Finale", "sports", "V9", 3, 8000, 2),
  E("E26", "Chess & Carrom Finals", "sports", "V9", 1, 5000, 3),
  E("E27", "Art Exhibition", "art", "V10", 2, 12000, 2),
  E("E28", "Live Mural Painting", "art", "V10", 3, 8000, 3),
  E("E29", "Startup Pitch Fest", "business", "V10", 2, 15000, 1),
  E("E30", "Closing Ceremony & Fireworks", "ceremony", "V1", 3, 20000, 1),
];

export const BASE_BUDGET = 500000;

export function buildScenario(
  budget = BASE_BUDGET,
  festivalName = "Aurora Fest 2025",
): Scenario {
  const scale = budget / BASE_BUDGET;
  const events = BASE_EVENTS.map((e) => {
    const c = Math.round((e.baseCost * scale) / 500) * 500;
    return { ...e, cost: c, baseCost: c };
  });
  return {
    festivalName,
    budget,
    attendees: 5000,
    volunteers: 50,
    venues: VENUES.map((v) => ({ ...v })),
    events,
  };
}

export interface CasePreset {
  id: CaseKind | "A" | "B";
  title: string;
  tagline: string;
  description: string;
  params: CrisisParams;
  budget: number;
  emojiLevel: "severe" | "moderate";
}

export const CASE_A: CasePreset = {
  id: "A",
  title: "Case A — The 10% Trim",
  tagline: "Warm-up",
  description:
    "The sponsor trims 10% (budget falls to ₹4,50,000). The same crises hit, but you have far more room. A gentle warm-up to learn the controls before the hard case.",
  params: { headlineId: "E02", closedVenueIds: ["V5", "V6"], cutPct: 0.1 },
  budget: 500000,
  emojiLevel: "moderate",
};

export const CASE_B: CasePreset = {
  id: "B",
  title: "Case B — The 30% Slash",
  tagline: "Official problem statement",
  description:
    "The anchor sponsor withdraws and funding drops 30% to ₹3,50,000. Handle the cancelled headline speaker, two closed venues, then re-cut the entire programme to survive the tighter budget.",
  params: { headlineId: "E02", closedVenueIds: ["V3", "V7"], cutPct: 0.3 },
  budget: 500000,
  emojiLevel: "severe",
};

export function buildCustomParams(
  headlineId: string,
  closedVenueIds: [string, string],
  cutPct: number,
): CrisisParams {
  return { headlineId, closedVenueIds, cutPct };
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  1: "Must-have",
  2: "Important",
  3: "Nice-to-have",
};

export function formatINR(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}
