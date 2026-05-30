// ChronoFlow persistence + types
export type ThemeName = "ocean" | "sunset" | "aurora" | "midnight";
export type ColorMode = "light" | "dark";

export interface Lap {
  id: string;
  index: number;
  lapMs: number;
  totalMs: number;
  at: number;
}

export interface Session {
  id: string;
  name: string;
  createdAt: number;
  endedAt: number;
  durationMs: number;
  laps: Lap[];
  goalMs?: number;
  goalHit?: boolean;
  notes?: string;
  tags?: string[];
  mode?: "stopwatch" | "pomodoro";
}

export interface Prefs {
  theme: ThemeName;
  mode: ColorMode;
  sound: boolean;
  haptics: boolean;
  particles: boolean;
}

const KEY_SESSIONS = "chronoflow.sessions.v1";
const KEY_PREFS = "chronoflow.prefs.v1";

export const defaultPrefs: Prefs = {
  theme: "ocean",
  mode: "dark",
  sound: true,
  haptics: true,
  particles: true,
};

export function loadSessions(): Session[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY_SESSIONS) || "[]");
  } catch {
    return [];
  }
}

export function saveSessions(s: Session[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY_SESSIONS, JSON.stringify(s.slice(0, 200)));
}

export function loadPrefs(): Prefs {
  if (typeof window === "undefined") return defaultPrefs;
  try {
    return { ...defaultPrefs, ...JSON.parse(localStorage.getItem(KEY_PREFS) || "{}") };
  } catch {
    return defaultPrefs;
  }
}

export function savePrefs(p: Prefs) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY_PREFS, JSON.stringify(p));
}

export function formatTime(ms: number, showMs = true): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const cs = Math.floor((ms % 1000) / 10);
  const base = h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return showMs ? `${base}.${String(cs).padStart(2, "0")}` : base;
}

export function exportLapsCSV(session: Session): string {
  const rows = [
    ["Lap", "Lap Time (ms)", "Total Time (ms)", "Lap Time", "Total Time", "Timestamp"],
    ...session.laps.map((l) => [
      String(l.index),
      String(l.lapMs),
      String(l.totalMs),
      formatTime(l.lapMs),
      formatTime(l.totalMs),
      new Date(l.at).toISOString(),
    ]),
  ];
  return rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
}

export function downloadCSV(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Compute analytics from sessions
export interface Analytics {
  todayMs: number;
  weekMs: number;
  totalMs: number;
  totalSessions: number;
  avgSessionMs: number;
  longestMs: number;
  streakDays: number;
  byDay: { date: string; ms: number; label: string }[];
}

export function computeAnalytics(sessions: Session[]): Analytics {
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const todayStart = startOfDay(now);

  let todayMs = 0;
  let weekMs = 0;
  let totalMs = 0;
  let longestMs = 0;
  const byDayMap: Record<string, number> = {};

  for (const s of sessions) {
    totalMs += s.durationMs;
    if (s.durationMs > longestMs) longestMs = s.durationMs;
    const d = new Date(s.createdAt);
    const dayKey = startOfDay(d).toString();
    byDayMap[dayKey] = (byDayMap[dayKey] || 0) + s.durationMs;
    if (startOfDay(d) === todayStart) todayMs += s.durationMs;
    const dayDiff = (todayStart - startOfDay(d)) / 86400000;
    if (dayDiff >= 0 && dayDiff < 7) weekMs += s.durationMs;
  }

  // 7-day chart
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(todayStart - (6 - i) * 86400000);
    const key = d.getTime().toString();
    return {
      date: d.toISOString().slice(0, 10),
      ms: byDayMap[key] || 0,
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
    };
  });

  // Streak
  let streakDays = 0;
  for (let i = 0; i < 365; i++) {
    const key = (todayStart - i * 86400000).toString();
    if (byDayMap[key]) streakDays++;
    else if (i === 0) continue; // today not required to count
    else break;
  }

  return {
    todayMs,
    weekMs,
    totalMs,
    totalSessions: sessions.length,
    avgSessionMs: sessions.length ? totalMs / sessions.length : 0,
    longestMs,
    streakDays,
    byDay,
  };
}
