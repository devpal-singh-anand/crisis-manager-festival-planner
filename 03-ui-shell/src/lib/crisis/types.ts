// Crisis Manager — core domain types
// Klymb Hackathon Problem 3: "Crisis Manager"

export type Priority = 1 | 2 | 3; // 1 = must-have, 2 = important, 3 = nice-to-have

export type EventStatus = "active" | "moved" | "scaled" | "merged" | "cut";

export interface FestEvent {
  id: string;
  name: string;
  category: string;
  venue: string; // venue id
  day: 1 | 2 | 3;
  cost: number; // current cost (mutates as decisions apply)
  baseCost: number; // original planned cost
  priority: Priority;
  headline: boolean;
  status: EventStatus;
  note?: string; // human explanation of last change
}

export interface Venue {
  id: string;
  name: string;
  type: string;
  capacity: number;
  closed?: boolean;
}

export interface Scenario {
  festivalName: string;
  budget: number;
  attendees: number;
  volunteers: number;
  venues: Venue[];
  events: FestEvent[];
}

export interface CrisisParams {
  headlineId: string; // which headline event's speaker cancels
  closedVenueIds: [string, string];
  cutPct: number; // sponsor cut percentage (0.3 = 30%)
}

export type CaseKind = "A" | "B" | "custom";

export interface ChangelogEntry {
  title: string;
  detail: string;
  delta: number; // spend change in rupees (+ spent more / - saved)
  ts: string;
}

export interface RunState {
  phase: 1 | 2 | 3 | 4; // current crisis phase; 4 = final report
  budgetOriginal: number;
  budgetCurrent: number;
  spend: number;
  decisions: Array<{ crisis: 1 | 2 | 3; option: string; label: string }>;
  changelog: ChangelogEntry[];
}

export interface CrisisRun {
  id: string;
  userId: string;
  name: string;
  kind: CaseKind;
  createdAt: string;
  updatedAt: string;
  scenario: Scenario;
  params: CrisisParams;
  state: RunState;
}

export interface User {
  id: string;
  username: string;
  salt: string;
  passHash: string;
  createdAt: string;
}

export interface ScoreBreakdown {
  completion: { score: number; max: number; kept: number; total: number };
  budget: { score: number; max: number; spend: number; budget: number; utilization: number };
  resources: { score: number; max: number; notes: string[] };
  adaptability: { score: number; max: number; notes: string[] };
  consistency: { score: number; max: number; notes: string[] };
  total: number;
}
