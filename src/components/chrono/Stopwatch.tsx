import { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, RotateCcw, Flag, Download, Focus, X, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTime, type Lap, type Session, exportLapsCSV, downloadCSV } from "@/lib/chrono-store";
import { cn } from "@/lib/utils";

interface Props {
  sessionName: string;
  goalMinutes?: number;
  pomodoro?: boolean;
  notes?: string;
  tags?: string[];
  onComplete: (session: Omit<Session, "id">) => void;
  focusMode: boolean;
  onToggleFocus: () => void;
  onSoundTick?: (type: "lap" | "goal" | "start") => void;
}

export function Stopwatch({
  sessionName,
  goalMinutes,
  pomodoro,
  notes,
  tags,
  onComplete,
  focusMode,
  onToggleFocus,
  onSoundTick,
}: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<Lap[]>([]);
  const [goalHit, setGoalHit] = useState(false);
  const startRef = useRef<number>(0);
  const accRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);

  const goalMs = goalMinutes ? goalMinutes * 60_000 : undefined;

  const tick = useCallback(() => {
    setElapsed(accRef.current + (performance.now() - startRef.current));
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    if (running) {
      startRef.current = performance.now();
      rafRef.current = requestAnimationFrame(tick);
    } else if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [running, tick]);

  useEffect(() => {
    if (goalMs && !goalHit && elapsed >= goalMs) {
      setGoalHit(true);
      onSoundTick?.("goal");
      if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
      if (pomodoro) {
        // auto-stop on pomodoro completion
        accRef.current = elapsed;
        setRunning(false);
      }
    }
  }, [elapsed, goalMs, goalHit, onSoundTick, pomodoro]);

  const handleStart = () => {
    if (!running && elapsed === 0) startedAtRef.current = Date.now();
    if (!running) {
      accRef.current = elapsed;
      setRunning(true);
      onSoundTick?.("start");
      if (navigator.vibrate) navigator.vibrate(20);
    } else {
      accRef.current = elapsed;
      setRunning(false);
      if (navigator.vibrate) navigator.vibrate(20);
    }
  };

  const handleLap = () => {
    if (!running) return;
    const prev = laps[0]?.totalMs || 0;
    const lap: Lap = {
      id: crypto.randomUUID(),
      index: laps.length + 1,
      totalMs: elapsed,
      lapMs: elapsed - prev,
      at: Date.now(),
    };
    setLaps((l) => [lap, ...l]);
    onSoundTick?.("lap");
    if (navigator.vibrate) navigator.vibrate(30);
  };

  const handleReset = () => {
    if (elapsed > 0 && startedAtRef.current) {
      onComplete({
        name: sessionName,
        createdAt: startedAtRef.current,
        endedAt: Date.now(),
        durationMs: elapsed,
        laps,
        goalMs,
        goalHit,
        notes,
        tags,
        mode: pomodoro ? "pomodoro" : "stopwatch",
      });
    }
    setRunning(false);
    setElapsed(0);
    setLaps([]);
    setGoalHit(false);
    accRef.current = 0;
  };

  const handleExport = () => {
    if (!laps.length) return;
    const csv = exportLapsCSV({
      id: "current",
      name: sessionName,
      createdAt: startedAtRef.current || Date.now(),
      endedAt: Date.now(),
      durationMs: elapsed,
      laps,
    });
    downloadCSV(`${sessionName.replace(/\s+/g, "-")}-laps.csv`, csv);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === "Space") {
        e.preventDefault();
        handleStart();
      } else if (e.key === "l" || e.key === "L") handleLap();
      else if (e.key === "r" || e.key === "R") handleReset();
      else if (e.key === "f" || e.key === "F") onToggleFocus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, elapsed, laps]);

  const progress = goalMs ? Math.min(100, (elapsed / goalMs) * 100) : 0;
  const fastest = laps.length > 1 ? Math.min(...laps.map((l) => l.lapMs)) : null;
  const slowest = laps.length > 1 ? Math.max(...laps.map((l) => l.lapMs)) : null;

  return (
    <div className={cn("relative", focusMode && "fixed inset-0 z-50 bg-background bg-mesh grid place-items-center p-6")}>
      <div className={cn("glass-strong rounded-3xl p-8 md:p-12", focusMode && "w-full max-w-4xl")}>
        {focusMode && (
          <button
            onClick={onToggleFocus}
            className="absolute top-6 right-6 glass rounded-full p-3 hover:scale-105 transition"
            aria-label="Exit focus"
          >
            <X className="size-5" />
          </button>
        )}

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className={cn("size-2 rounded-full", running ? "bg-accent" : "bg-muted-foreground/40")}>
              {running && <span className="block size-full rounded-full bg-accent pulse-ring" />}
            </span>
            <span className="font-medium">{running ? "Running" : elapsed > 0 ? "Paused" : "Ready"}</span>
            <span className="text-muted-foreground/60">· {sessionName}</span>
          </div>
          <button
            onClick={onToggleFocus}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 glass rounded-full px-3 py-1.5"
          >
            <Focus className="size-3.5" />
            {focusMode ? "Exit focus" : "Focus mode"}
          </button>
        </div>

        {/* Circular dial */}
        <div className="relative grid place-items-center my-4">
          <svg viewBox="0 0 200 200" className="w-64 h-64 md:w-80 md:h-80 -rotate-90">
            <defs>
              <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="var(--grad-from)" />
                <stop offset="50%" stopColor="var(--grad-via)" />
                <stop offset="100%" stopColor="var(--grad-to)" />
              </linearGradient>
            </defs>
            <circle cx="100" cy="100" r="92" fill="none" stroke="var(--border)" strokeWidth="4" />
            {goalMs && (
              <circle
                cx="100" cy="100" r="92" fill="none"
                stroke="url(#ring)" strokeWidth="6" strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 92}`}
                strokeDashoffset={`${2 * Math.PI * 92 * (1 - progress / 100)}`}
                style={{ transition: "stroke-dashoffset 0.2s linear" }}
              />
            )}
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <div className="text-center">
              {pomodoro && goalMs && (
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1 flex items-center justify-center gap-1">
                  <Timer className="size-3" /> Pomodoro
                </div>
              )}
              <div className="font-mono num-tabular text-5xl md:text-7xl font-bold tracking-tight text-gradient">
                {formatTime(pomodoro && goalMs ? Math.max(0, goalMs - elapsed) : elapsed)}
              </div>
              {goalMs && (
                <div className="mt-3 text-xs text-muted-foreground">
                  Goal {formatTime(goalMs, false)} · {Math.floor(progress)}%
                  {goalHit && <span className="ml-2 text-accent">✓ Achieved</span>}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
          <Button
            onClick={handleStart}
            size="lg"
            className="bg-brand text-primary-foreground glow rounded-full px-8 h-14 text-base hover:opacity-95 hover:scale-105 transition"
          >
            {running ? <Pause className="size-5 mr-2" /> : <Play className="size-5 mr-2" />}
            {running ? "Pause" : elapsed > 0 ? "Resume" : "Start"}
          </Button>
          <Button
            onClick={handleLap}
            disabled={!running}
            variant="secondary"
            size="lg"
            className="glass rounded-full h-14 px-6"
          >
            <Flag className="size-4 mr-2" /> Lap
          </Button>
          <Button
            onClick={handleReset}
            variant="secondary"
            size="lg"
            className="glass rounded-full h-14 px-6"
            disabled={elapsed === 0 && !laps.length}
          >
            <RotateCcw className="size-4 mr-2" /> Reset
          </Button>
          <Button
            onClick={handleExport}
            variant="ghost"
            size="lg"
            className="rounded-full h-14 px-6"
            disabled={!laps.length}
          >
            <Download className="size-4 mr-2" /> Export
          </Button>
        </div>

        {/* Shortcut hints */}
        <div className="mt-6 flex flex-wrap justify-center gap-2 text-[11px] text-muted-foreground">
          {[["Space", "Start/Pause"], ["L", "Lap"], ["R", "Reset"], ["F", "Focus"]].map(([k, v]) => (
            <span key={k} className="glass rounded-full px-2.5 py-1">
              <kbd className="font-mono font-medium">{k}</kbd> {v}
            </span>
          ))}
        </div>

        {/* Laps */}
        {laps.length > 0 && (
          <div className="mt-8 glass rounded-2xl overflow-hidden">
            <div className="grid grid-cols-12 px-5 py-3 text-xs uppercase tracking-wider text-muted-foreground border-b border-glass-border">
              <div className="col-span-2">#</div>
              <div className="col-span-5">Lap</div>
              <div className="col-span-5 text-right">Total</div>
            </div>
            <div className="max-h-72 overflow-y-auto">
              {laps.map((l) => {
                const isFast = fastest !== null && l.lapMs === fastest;
                const isSlow = slowest !== null && l.lapMs === slowest;
                return (
                  <div
                    key={l.id}
                    className="grid grid-cols-12 px-5 py-3 border-b border-glass-border/40 last:border-0 hover:bg-muted/30 transition animate-fade-up"
                  >
                    <div className="col-span-2 font-mono text-sm text-muted-foreground">
                      {String(l.index).padStart(2, "0")}
                    </div>
                    <div
                      className={cn(
                        "col-span-5 font-mono num-tabular text-sm",
                        isFast && "text-accent font-semibold",
                        isSlow && "text-destructive font-semibold"
                      )}
                    >
                      {formatTime(l.lapMs)}
                      {isFast && <span className="ml-2 text-[10px] uppercase">fastest</span>}
                      {isSlow && <span className="ml-2 text-[10px] uppercase">slowest</span>}
                    </div>
                    <div className="col-span-5 text-right font-mono num-tabular text-sm">
                      {formatTime(l.totalMs)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
