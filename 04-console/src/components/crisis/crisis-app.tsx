"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CalendarClock, LogOut, Megaphone, Radar, Trash2, Users, Wallet } from "lucide-react";
import type { CrisisRun, User } from "@/lib/crisis/types";
import {
  createRun,
  applyPhase1,
  applyPhase2,
  beginPhase3,
  applyPhase3,
  applyPhase1Dynamic,
  applyPhase2Dynamic,
  type Phase2Decisions,
  type CutChoice,
} from "@/lib/crisis/engine";
import { currentUser, logout, saveRun, loadRuns, deleteRun } from "@/lib/crisis/auth";
import { AuthModal } from "./auth-modal";
import { ResumeOffer, type OfferMode } from "./resume-offer";
import { CasePicker, type LaunchPayload } from "./case-picker";
import { ConsoleView } from "./console-view";
import { ReportView } from "./report-view";
import { WelcomeTour, TOUR_SEEN_KEY } from "./welcome-tour";
import { CountUp } from "./bits";
import { formatMoney, useCurrency } from "@/lib/crisis/currency";
import { CurrencyPicker } from "./currency-picker";

type Screen = "home" | "console";

interface Offer {
  run: CrisisRun;
  mode: OfferMode;
  fresh?: () => void | Promise<void>; // what "Start fresh" does (launch mode)
}

// the most recent crisis that was actually played into (past interruption 1) but never reached the report
function latestUnfinished(list: CrisisRun[], kind?: string): CrisisRun | undefined {
  return list
    .filter((r) => r.state.phase < 4 && (r.state.phase > 1 || r.state.decisions.length > 0) && (!kind || r.kind === kind))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}

export function CrisisApp() {
  const currency = useCurrency(); // re-renders the whole app when the currency or its rates change
  const [booted, setBooted] = React.useState(false);
  const [user, setUser] = React.useState<User | null>(null);
  const [authOpen, setAuthOpen] = React.useState(false);
  const [screen, setScreen] = React.useState<Screen>("home");
  const [runs, setRuns] = React.useState<CrisisRun[]>([]);
  const [activeRun, setActiveRun] = React.useState<CrisisRun | null>(null);
  const [tourOpen, setTourOpen] = React.useState(false);
  const [offer, setOffer] = React.useState<Offer | null>(null);
  // a case clicked before registering: launched automatically right after registration / login
  const pendingLaunchRef = React.useRef<LaunchPayload | null>(null);

  // boot: restore session + this user's saved runs (IndexedDB)
  React.useEffect(() => {
    (async () => {
      let bootRun: CrisisRun | undefined;
      try {
        const u = await currentUser();
        if (u) {
          setUser(u);
          const list = (await loadRuns(u.id)) as CrisisRun[];
          setRuns(list);
          bootRun = latestUnfinished(list);
        }
      } catch {
        /* fresh browser */
      }
      if (!localStorage.getItem(TOUR_SEEN_KEY)) setTourOpen(true);
      else if (bootRun) setOffer({ run: bootRun, mode: "login" }); // reloaded mid-crisis: ask about resuming
      setBooted(true);
    })();
  }, []);

  async function refreshRuns(u: User): Promise<CrisisRun[]> {
    const list = (await loadRuns(u.id)) as CrisisRun[];
    setRuns(list);
    return list;
  }

  async function persist(run: CrisisRun, owner?: User) {
    await saveRun(run);
    setActiveRun(run);
    await refreshRuns(owner ?? user!);
  }

  async function handleLaunch(payload: LaunchPayload, userOverride?: User, skipOffer = false) {
    const owner = userOverride ?? user;
    if (!owner) {
      pendingLaunchRef.current = payload;
      setAuthOpen(true);
      toast.info("Register or log in first — then your crisis launches automatically.");
      return;
    }
    // an unfinished run of this same case already exists: ask before starting from zero
    if (!skipOffer && payload.kind !== "custom") {
      const un = latestUnfinished(runs, payload.kind);
      if (un) {
        setOffer({ run: un, mode: "launch", fresh: () => handleLaunch(payload, owner, true) });
        return;
      }
    }
    const run = createRun(owner.id, payload.kind, payload.name, payload.params, payload.budget, payload.festivalName);
    await persist(run, owner);
    setScreen("console");
    toast.success(`Crisis launched — ${run.name}`, {
      description: "Interruption 1 is already on the phone.",
    });
  }

  function resumeRun(r: CrisisRun) {
    setOffer(null);
    setActiveRun(r);
    setScreen("console");
  }

  async function handleDecide(phase: 1 | 2, optionId: string) {
    if (!activeRun) return;
    let run = activeRun;
    run = phase === 1 ? applyPhase1(run, optionId) : applyPhase2(run, optionId);
    if (phase === 2) run = beginPhase3(run);
    await persist(run);
  }

  // custom crises only: the person sets the replacement price and decides every affected event
  async function handleDecideCustom1(replacementCost: number) {
    if (!activeRun) return;
    await persist(applyPhase1Dynamic(activeRun, replacementCost));
  }

  async function handleDecideCustom2(decisions: Phase2Decisions) {
    if (!activeRun) return;
    try {
      const run = beginPhase3(applyPhase2Dynamic(activeRun, decisions));
      await persist(run);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "That venue plan does not add up.");
    }
  }

  async function handleLock(choices: Record<string, CutChoice>) {
    if (!activeRun) return;
    const run = applyPhase3(activeRun, choices);
    await persist(run);
    toast.success("Plan locked — final report ready.");
  }

  async function handleDelete(runId: string) {
    await deleteRun(runId);
    if (activeRun?.id === runId) {
      setActiveRun(null);
      setScreen("home");
    }
    await refreshRuns(user!);
    toast.success("Run deleted.");
  }

  async function handleLogout() {
    logout();
    setUser(null);
    setRuns([]);
    setActiveRun(null);
    setScreen("home");
    toast.success("Logged out — profiles stay safe in IndexedDB.");
  }

  if (!booted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <Radar className="h-10 w-10 animate-pulse text-amber-500" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* header */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/70 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-zinc-950">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm leading-none font-black tracking-wide">CRISIS COMMAND</div>
              <div className="text-[10px] tracking-wider text-zinc-500 uppercase">
                Klymb Problem 3 · fest recovery sim
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTourOpen(true)}
              className="text-zinc-500 hover:text-amber-300"
              aria-label="Replay the intro tour"
            >
              ?
            </Button>
            {user ? (
              <>
                <Badge
                  variant="outline"
                  className="hidden border-zinc-700 bg-zinc-900 font-normal text-zinc-300 sm:flex"
                >
                  <span className="mr-1.5 text-amber-400">●</span>
                  {user.username} · {runs.length} run{runs.length === 1 ? "" : "s"}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
                >
                  <LogOut className="mr-1 h-3.5 w-3.5" /> Log out
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                onClick={() => setAuthOpen(true)}
                className="bg-gradient-to-r from-amber-500 to-orange-600 font-bold text-zinc-950 hover:from-amber-400"
              >
                Register / Login
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* animated backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-amber-500/8 blur-[120px]" />
        <div className="absolute top-1/3 -right-32 h-80 w-80 rounded-full bg-red-600/8 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-teal-500/6 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <AnimatePresence mode="wait">
          {screen === "home" ? (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="space-y-10"
            >
              {/* hero */}
              <section className="text-center">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="mx-auto inline-flex items-center gap-2 rounded-full border border-red-900/60 bg-red-950/40 px-3 py-1 text-[11px] font-bold tracking-[0.2em] text-red-300 uppercase"
                >
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                  3 interruptions incoming
                </motion.div>
                <h1 className="mt-4 text-3xl leading-tight font-black tracking-tight sm:text-5xl">
                  <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-orange-500 bg-clip-text text-transparent">
                    5,000 attendees.
                  </span>
                  <br />
                  A headline act gone, two venues sealed,{" "}
                  <span className="text-red-400">30% of the money — gone.</span>
            <CurrencyPicker />
                </h1>
                <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                  Command a 30-activity college festival through three escalating crises. Make the
                  calls, cut the budget, defend the plan — and get scored against the official
                  rubric. <span className="text-amber-300">Register</span> to save every run to your
                  own IndexedDB profile.
                </p>
                <div className="mx-auto mt-6 grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-5">
                  <Stat icon={<Users className="h-4 w-4" />} value={5000} label="Attendees" />
                  <Stat icon={<Radar className="h-4 w-4" />} value={50} label="Volunteers" />
                  <Stat icon={<CalendarClock className="h-4 w-4" />} value={10} label="Venues" />
                  <Stat icon={<Megaphone className="h-4 w-4" />} value={30} label="Activities" />
                  <Stat icon={<Wallet className="h-4 w-4" />} value={500000} label={`Budget (${currency.code})`} inr />
                </div>
              </section>

              {/* case picker */}
              <section>
                <SectionTitle>Pick your crisis</SectionTitle>
                <CasePicker onLaunch={handleLaunch} />
              </section>

              {/* saved runs */}
              {user && (
                <section>
                  <SectionTitle>Your command history ({runs.length})</SectionTitle>
                  {runs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-sm text-zinc-500">
                      No runs yet under this profile — launch a crisis above. Everything you do is
                      saved per-user in IndexedDB, and survives refresh.
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {runs
                        .slice()
                        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                        .map((r) => {
                          const done = r.state.phase === 4;
                          return (
                            <motion.div
                              key={r.id}
                              layout
                              whileHover={{ y: -3 }}
                              className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="truncate text-sm font-bold text-zinc-100">
                                    {r.name}
                                  </div>
                                  <div className="text-[11px] text-zinc-500">
                                    {r.scenario.festivalName} · {formatMoney(r.state.budgetCurrent)}{" "}
                                    ceiling
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleDelete(r.id)}
                                  className="rounded-md p-1.5 text-zinc-600 transition-colors hover:bg-red-950/40 hover:text-red-400"
                                  aria-label="Delete run"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                              <div className="mt-2 flex items-center gap-1.5">
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] font-bold ${
                                    done
                                      ? "border-emerald-800 bg-emerald-950/40 text-emerald-400"
                                      : "border-amber-800 bg-amber-950/40 text-amber-300"
                                  }`}
                                >
                                  {done ? "RESOLVED" : `PHASE ${r.state.phase}/3`}
                                </Badge>
                                <span className="font-mono text-[11px] text-zinc-400">
                                  spend {formatMoney(r.state.spend)}
                                </span>
                              </div>
                              <Button
                                size="sm"
                                className="mt-3 w-full bg-zinc-100 font-bold text-zinc-950 hover:bg-white"
                                onClick={() => {
                                  setActiveRun(r);
                                  setScreen("console");
                                }}
                              >
                                {done ? "View report" : "Resume crisis"}
                              </Button>
                            </motion.div>
                          );
                        })}
                    </div>
                  )}
                </section>
              )}

              {/* how it works */}
              <section>
                <SectionTitle>How command works</SectionTitle>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      t: "1 · Register your profile",
                      d: "Accounts live in this browser's IndexedDB — salted SHA-256 passwords, zero server. Register multiple commanders; each one's runs stay separate.",
                    },
                    {
                      t: "2 · Ride the three crises",
                      d: "Speaker cancels → venues close → sponsor cuts. Every option is priced live against your budget, and every event move is tracked.",
                    },
                    {
                      t: "3 · Lock a feasible plan",
                      d: "Perform budget surgery on 30 activities, keep every constraint satisfied, and get scored /100 on the official rubric with full explanations.",
                    },
                  ].map((c) => (
                    <div key={c.t} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                      <div className="text-[13px] font-bold text-amber-300">{c.t}</div>
                      <p className="mt-1.5 text-[12px] leading-relaxed text-zinc-400">{c.d}</p>
                    </div>
                  ))}
                </div>
              </section>
            </motion.div>
          ) : (
            activeRun && (
              <motion.div
                key="console"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                className="space-y-8"
              >
                <ConsoleView
                  run={activeRun}
                  onDecide={handleDecide}
                  onDecideCustom1={handleDecideCustom1}
                  onDecideCustom2={handleDecideCustom2}
                  onLock={handleLock}
                  onHome={() => setScreen("home")}
                />
                {activeRun.state.phase === 4 && (
                  <ReportView run={activeRun} onHome={() => setScreen("home")} />
                )}
              </motion.div>
            )
          )}
        </AnimatePresence>
      </main>

      {/* footer */}
      <footer className="mt-auto border-t border-zinc-800/70 bg-zinc-950/90 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-zinc-500">
          <span>
            Crisis Command — Klymb Vibe Code Hackathon · Problem 3: Crisis Manager
          </span>
          <span className="font-mono">per-user state · IndexedDB · Next.js</span>
        </div>
      </footer>

      <AuthModal
        open={authOpen}
        onOpenChange={(o) => {
          setAuthOpen(o);
          if (!o) pendingLaunchRef.current = null; // closed without signing in: forget the click
        }}
        onAuthed={async (u) => {
          const pending = pendingLaunchRef.current; // read before any await
          pendingLaunchRef.current = null;
          setUser(u);
          const list = await refreshRuns(u);
          const showOffer = (o: Offer) => setTimeout(() => setOffer(o), 350); // let the auth modal finish closing
          if (pending) {
            const un = pending.kind === "custom" ? undefined : latestUnfinished(list, pending.kind);
            if (un) showOffer({ run: un, mode: "launch", fresh: () => handleLaunch(pending, u, true) });
            else {
              toast.success(`Welcome aboard, ${u.username} — let's go to ${pending.name}!`);
              await handleLaunch(pending, u, true);
            }
          } else {
            // plain login / register: if a crisis was left half-played, ask about resuming it
            const un = latestUnfinished(list);
            if (un) showOffer({ run: un, mode: "login" });
          }
        }}
      />
      <ResumeOffer
        run={offer?.run ?? null}
        mode={offer?.mode ?? "login"}
        onResume={() => offer && resumeRun(offer.run)}
        onFresh={async () => {
          const o = offer;
          setOffer(null);
          if (o?.fresh) await o.fresh();
        }}
        onClose={() => setOffer(null)}
      />
      <WelcomeTour open={tourOpen} onOpenChange={setTourOpen} />
    </div>
  );
}

function Stat({
  icon,
  value,
  label,
  inr = false,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  inr?: boolean;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-center backdrop-blur">
      <div className="flex items-center justify-center gap-1.5 text-amber-400">{icon}</div>
      <div className="mt-1 font-mono text-lg font-black text-zinc-100 tabular-nums sm:text-xl">
        <CountUp value={value} money={inr} />
      </div>
      <div className="text-[10px] tracking-wider text-zinc-500 uppercase">{label}</div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-sm font-bold tracking-[0.2em] text-zinc-400 uppercase">
      <span className="h-1 w-6 rounded-full bg-gradient-to-r from-amber-500 to-transparent" />
      {children}
    </h2>
  );
}
