import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Zap, ChevronRight, Timer } from "lucide-react";
import { Stopwatch } from "@/components/chrono/Stopwatch";
import { AnalyticsPanel } from "@/components/chrono/Analytics";
import { Achievements } from "@/components/chrono/Achievements";
import { SettingsPanel } from "@/components/chrono/Sidebar";
import { Particles } from "@/components/chrono/Particles";
import {
  loadPrefs, savePrefs, loadSessions, saveSessions,
  computeAnalytics, type Session, type Prefs, defaultPrefs,
} from "@/lib/chrono-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ChronoFlow — Premium Focus Timer" },
      { name: "description", content: "Beautiful focus timer with sessions, analytics, streaks, themes and goals." },
    ],
  }),
  component: Index,
  ssr: false,
});

interface SessionTab {
  id: string;
  name: string;
  goalMinutes?: number;
  pomodoro?: boolean;
  notes?: string;
  tags?: string[];
}

function Index() {
  const [prefs, setPrefsState] = useState<Prefs>(defaultPrefs);
  const [sessions, setSessionsState] = useState<Session[]>([]);
  const [tabs, setTabs] = useState<SessionTab[]>([
    { id: crypto.randomUUID(), name: "Deep work", goalMinutes: 25, pomodoro: false, tags: [], notes: "" },
  ]);
  const [activeId, setActiveId] = useState(() => tabs[0].id);
  const [focusMode, setFocusMode] = useState(false);

  // Load persisted
  useEffect(() => {
    setPrefsState(loadPrefs());
    setSessionsState(loadSessions());
  }, []);

  // Apply theme + mode
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.classList.toggle("dark", prefs.mode === "dark");
  }, [prefs.theme, prefs.mode]);

  const setPrefs = (p: Prefs) => {
    setPrefsState(p);
    savePrefs(p);
  };

  const addSession = (s: Omit<Session, "id">) => {
    const full: Session = { ...s, id: crypto.randomUUID() };
    const next = [full, ...sessions];
    setSessionsState(next);
    saveSessions(next);
  };

  const playSound = (type: "lap" | "goal" | "start") => {
    if (!prefs.sound) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      const freq = type === "goal" ? 880 : type === "lap" ? 660 : 440;
      o.frequency.value = freq;
      o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      o.start();
      o.stop(ctx.currentTime + 0.26);
      if (type === "goal") {
        const o2 = ctx.createOscillator();
        o2.connect(g);
        o2.frequency.value = 1320;
        o2.type = "sine";
        o2.start(ctx.currentTime + 0.18);
        o2.stop(ctx.currentTime + 0.45);
      }
    } catch {}
  };

  const analytics = useMemo(() => computeAnalytics(sessions), [sessions]);
  const active = tabs.find((t) => t.id === activeId) || tabs[0];

  const addTab = () => {
    const t: SessionTab = {
      id: crypto.randomUUID(),
      name: `Session ${tabs.length + 1}`,
      goalMinutes: 25,
    };
    setTabs([...tabs, t]);
    setActiveId(t.id);
  };

  const updateTab = (id: string, patch: Partial<SessionTab>) => {
    setTabs(tabs.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) return;
    const next = tabs.filter((t) => t.id !== id);
    setTabs(next);
    if (activeId === id) setActiveId(next[0].id);
  };

  return (
    <div className="min-h-screen bg-background bg-mesh relative">
      {prefs.particles && !focusMode && <Particles count={28} />}

      {!focusMode && (
        <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/60 border-b border-glass-border">
          <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-xl bg-brand grid place-items-center glow">
                <Zap className="size-5 text-primary-foreground" fill="currentColor" />
              </div>
              <div>
                <div className="font-display font-bold text-lg leading-none">ChronoFlow</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Focus · Track · Win</div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <div className="hidden md:flex items-center gap-1.5 glass rounded-full px-3 py-1.5">
                <span className="size-1.5 rounded-full bg-accent animate-pulse" />
                Streak <span className="font-bold text-foreground">{analytics.streakDays}d</span>
              </div>
              <button
                onClick={() => setPrefs({ ...prefs, mode: prefs.mode === "dark" ? "light" : "dark" })}
                className="glass rounded-full px-3 py-1.5 hover:scale-105 transition"
              >
                {prefs.mode === "dark" ? "Light" : "Dark"}
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={cn("max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12", focusMode && "p-0")}>
        {!focusMode && (
          <section className="mb-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1 text-xs mb-4 animate-fade-up">
              <ChevronRight className="size-3" /> Premium productivity platform
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight animate-fade-up">
              Where focus becomes <span className="text-gradient">flow</span>.
            </h1>
            <p className="mt-4 text-muted-foreground text-lg max-w-xl animate-fade-up">
              A stopwatch reimagined as a productivity studio — multi-session timers, goal tracking,
              streaks and beautiful analytics, all in one elegant workspace.
            </p>
          </section>
        )}

        <div className={cn("grid gap-8", !focusMode && "lg:grid-cols-[1fr_360px]")}>
          {/* Main column */}
          <div className="space-y-6">
            {!focusMode && (
              <div className="glass rounded-2xl p-2 flex items-center gap-1 overflow-x-auto">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveId(t.id)}
                    className={cn(
                      "group relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm whitespace-nowrap transition",
                      activeId === t.id
                        ? "bg-brand text-primary-foreground glow"
                        : "hover:bg-muted/40"
                    )}
                  >
                    <span className="size-1.5 rounded-full bg-current opacity-60" />
                    {t.name}
                    {tabs.length > 1 && (
                      <span
                        onClick={(e) => { e.stopPropagation(); closeTab(t.id); }}
                        className="opacity-0 group-hover:opacity-70 hover:opacity-100 ml-1"
                      >×</span>
                    )}
                  </button>
                ))}
                <button
                  onClick={addTab}
                  className="rounded-xl p-2 hover:bg-muted/40 transition"
                  aria-label="New session"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            )}

            {!focusMode && (
              <div className="glass rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Name</label>
                  <input
                    value={active.name}
                    onChange={(e) => updateTab(active.id, { name: e.target.value })}
                    className="bg-transparent border-b border-border focus:border-primary outline-none text-sm font-medium flex-1 min-w-32 py-1"
                  />
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Goal (min)</label>
                  <input
                    type="number"
                    min={0}
                    value={active.goalMinutes ?? ""}
                    onChange={(e) =>
                      updateTab(active.id, {
                        goalMinutes: e.target.value ? Math.max(0, Number(e.target.value)) : undefined,
                      })
                    }
                    className="bg-transparent border-b border-border focus:border-primary outline-none text-sm font-mono w-20 py-1"
                    placeholder="25"
                  />
                  <button
                    onClick={() => updateTab(active.id, { pomodoro: !active.pomodoro })}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition",
                      active.pomodoro ? "bg-brand text-primary-foreground glow" : "glass hover:scale-105"
                    )}
                  >
                    <Timer className="size-3.5" />
                    Pomodoro {active.pomodoro ? "on" : "off"}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider">Tags</label>
                  <input
                    value={(active.tags ?? []).join(", ")}
                    onChange={(e) =>
                      updateTab(active.id, {
                        tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean),
                      })
                    }
                    placeholder="design, deep-work"
                    className="bg-transparent border-b border-border focus:border-primary outline-none text-sm flex-1 min-w-32 py-1"
                  />
                </div>
                <div className="flex items-start gap-3">
                  <label className="text-xs text-muted-foreground uppercase tracking-wider pt-2">Notes</label>
                  <textarea
                    value={active.notes ?? ""}
                    onChange={(e) => updateTab(active.id, { notes: e.target.value })}
                    placeholder="What are you working on?"
                    rows={2}
                    className="bg-transparent border border-border focus:border-primary outline-none text-sm flex-1 rounded-lg p-2 resize-none"
                  />
                </div>
                {(active.tags?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {active.tags!.map((t) => (
                      <span key={t} className="text-[10px] uppercase tracking-wider glass rounded-full px-2 py-0.5">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Stopwatch
              key={active.id}
              sessionName={active.name}
              goalMinutes={active.goalMinutes}
              pomodoro={active.pomodoro}
              notes={active.notes}
              tags={active.tags}
              onComplete={addSession}
              focusMode={focusMode}
              onToggleFocus={() => setFocusMode((f) => !f)}
              onSoundTick={playSound}
            />

            {!focusMode && <AnalyticsPanel a={analytics} />}
            {!focusMode && <Achievements a={analytics} />}
          </div>

          {!focusMode && (
            <aside className="space-y-6">
              <SettingsPanel
                prefs={prefs}
                setPrefs={setPrefs}
                sessions={sessions}
                onClear={() => {
                  setSessionsState([]);
                  saveSessions([]);
                }}
              />
            </aside>
          )}
        </div>

        {!focusMode && (
          <footer className="mt-16 pb-8 text-center text-xs text-muted-foreground">
            Crafted for makers, thinkers and doers. <span className="text-gradient font-semibold">ChronoFlow</span>
          </footer>
        )}
      </main>
    </div>
  );
}
