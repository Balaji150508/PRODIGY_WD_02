import { Sun, Moon, Volume2, VolumeX, Sparkles, Vibrate } from "lucide-react";
import type { Prefs, ThemeName, Session } from "@/lib/chrono-store";
import { formatTime, exportLapsCSV, downloadCSV } from "@/lib/chrono-store";
import { cn } from "@/lib/utils";

const THEMES: { id: ThemeName; label: string; colors: string[] }[] = [
  { id: "ocean", label: "Ocean", colors: ["#3b82f6", "#06b6d4", "#10b981"] },
  { id: "sunset", label: "Sunset", colors: ["#f97316", "#ef4444", "#ec4899"] },
  { id: "aurora", label: "Aurora", colors: ["#10b981", "#06b6d4", "#8b5cf6"] },
  { id: "midnight", label: "Midnight", colors: ["#6366f1", "#7c3aed", "#a855f7"] },
];

interface Props {
  prefs: Prefs;
  setPrefs: (p: Prefs) => void;
  sessions: Session[];
  onClear: () => void;
}

export function SettingsPanel({ prefs, setPrefs, sessions, onClear }: Props) {
  return (
    <div className="grid gap-6">
      <div className="glass-strong rounded-2xl p-6">
        <h3 className="font-semibold mb-1">Theme</h3>
        <p className="text-xs text-muted-foreground mb-4">Choose your color story</p>
        <div className="grid grid-cols-2 gap-3">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => setPrefs({ ...prefs, theme: t.id })}
              className={cn(
                "glass rounded-xl p-4 text-left transition hover:scale-[1.02]",
                prefs.theme === t.id && "ring-2 ring-primary"
              )}
            >
              <div
                className="h-10 rounded-lg mb-3"
                style={{ background: `linear-gradient(135deg, ${t.colors.join(", ")})` }}
              />
              <div className="text-sm font-medium">{t.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="glass-strong rounded-2xl p-6">
        <h3 className="font-semibold mb-4">Preferences</h3>
        <div className="space-y-2">
          <Toggle
            icon={prefs.mode === "dark" ? <Moon className="size-4" /> : <Sun className="size-4" />}
            label="Dark mode"
            on={prefs.mode === "dark"}
            onChange={(v) => setPrefs({ ...prefs, mode: v ? "dark" : "light" })}
          />
          <Toggle
            icon={prefs.sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            label="Sound notifications"
            on={prefs.sound}
            onChange={(v) => setPrefs({ ...prefs, sound: v })}
          />
          <Toggle
            icon={<Vibrate className="size-4" />}
            label="Haptic feedback"
            on={prefs.haptics}
            onChange={(v) => setPrefs({ ...prefs, haptics: v })}
          />
          <Toggle
            icon={<Sparkles className="size-4" />}
            label="Particle background"
            on={prefs.particles}
            onChange={(v) => setPrefs({ ...prefs, particles: v })}
          />
        </div>
      </div>

      <div className="glass-strong rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold">Session history</h3>
            <p className="text-xs text-muted-foreground">{sessions.length} saved</p>
          </div>
          {sessions.length > 0 && (
            <button
              onClick={onClear}
              className="text-xs text-destructive hover:underline"
            >
              Clear all
            </button>
          )}
        </div>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No sessions yet. Complete a timer to see it here.
          </p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {sessions.slice(0, 30).map((s) => (
              <div key={s.id} className="glass rounded-xl p-3 flex items-center gap-3 animate-fade-up">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{s.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(s.createdAt).toLocaleString()} · {s.laps.length} laps
                    {s.goalHit && <span className="ml-1.5 text-accent">· Goal ✓</span>}
                  </div>
                </div>
                <div className="font-mono num-tabular font-semibold text-sm">{formatTime(s.durationMs, false)}</div>
                {s.laps.length > 0 && (
                  <button
                    onClick={() => downloadCSV(`${s.name}-${s.id.slice(0, 6)}.csv`, exportLapsCSV(s))}
                    className="text-xs glass rounded-full px-2.5 py-1 hover:scale-105 transition"
                  >
                    CSV
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Toggle({
  icon, label, on, onChange,
}: { icon: React.ReactNode; label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className="w-full flex items-center gap-3 py-3 px-1 hover:bg-muted/30 rounded-lg transition"
    >
      <span className="text-muted-foreground">{icon}</span>
      <span className="flex-1 text-left text-sm">{label}</span>
      <span
        className={cn(
          "w-10 h-6 rounded-full p-0.5 transition",
          on ? "bg-brand" : "bg-muted"
        )}
      >
        <span
          className={cn(
            "block size-5 rounded-full bg-white shadow transition-transform",
            on && "translate-x-4"
          )}
        />
      </span>
    </button>
  );
}
