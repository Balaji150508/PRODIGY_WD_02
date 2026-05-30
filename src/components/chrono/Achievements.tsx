import { Award, Flame, Clock, Target, Zap, Crown, Sparkles, Rocket } from "lucide-react";
import type { Analytics } from "@/lib/chrono-store";
import { cn } from "@/lib/utils";

interface Badge {
  id: string;
  label: string;
  desc: string;
  icon: typeof Award;
  achieved: boolean;
  progress: number; // 0..1
}

export function computeBadges(a: Analytics): Badge[] {
  const hours = a.totalMs / 3_600_000;
  return [
    { id: "first", label: "First Tick", desc: "Complete your first session", icon: Sparkles, achieved: a.totalSessions >= 1, progress: Math.min(1, a.totalSessions / 1) },
    { id: "ten", label: "Getting Started", desc: "10 sessions completed", icon: Zap, achieved: a.totalSessions >= 10, progress: Math.min(1, a.totalSessions / 10) },
    { id: "fifty", label: "Consistent", desc: "50 sessions completed", icon: Rocket, achieved: a.totalSessions >= 50, progress: Math.min(1, a.totalSessions / 50) },
    { id: "hour", label: "Hour Hero", desc: "1 hour of total focus", icon: Clock, achieved: hours >= 1, progress: Math.min(1, hours / 1) },
    { id: "ten_hour", label: "Deep Diver", desc: "10 hours of total focus", icon: Target, achieved: hours >= 10, progress: Math.min(1, hours / 10) },
    { id: "streak3", label: "On Fire", desc: "3-day streak", icon: Flame, achieved: a.streakDays >= 3, progress: Math.min(1, a.streakDays / 3) },
    { id: "streak7", label: "Week Warrior", desc: "7-day streak", icon: Award, achieved: a.streakDays >= 7, progress: Math.min(1, a.streakDays / 7) },
    { id: "streak30", label: "Unstoppable", desc: "30-day streak", icon: Crown, achieved: a.streakDays >= 30, progress: Math.min(1, a.streakDays / 30) },
  ];
}

export function Achievements({ a }: { a: Analytics }) {
  const badges = computeBadges(a);
  const unlocked = badges.filter((b) => b.achieved).length;
  return (
    <div className="glass-strong rounded-2xl p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="font-semibold text-lg">Achievements</h3>
          <p className="text-xs text-muted-foreground">{unlocked} of {badges.length} unlocked</p>
        </div>
        <div className="text-xs glass rounded-full px-3 py-1.5 font-medium">
          {Math.round((unlocked / badges.length) * 100)}%
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {badges.map((b) => (
          <div
            key={b.id}
            className={cn(
              "glass rounded-xl p-4 transition relative overflow-hidden",
              b.achieved ? "ring-1 ring-primary/50" : "opacity-60"
            )}
            title={b.desc}
          >
            <div
              className={cn(
                "size-10 rounded-lg grid place-items-center mb-2",
                b.achieved ? "bg-brand glow" : "bg-muted"
              )}
            >
              <b.icon className={cn("size-5", b.achieved ? "text-primary-foreground" : "text-muted-foreground")} />
            </div>
            <div className="text-sm font-medium leading-tight">{b.label}</div>
            <div className="text-[10px] text-muted-foreground mt-0.5">{b.desc}</div>
            {!b.achieved && (
              <div className="mt-2 h-1 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-brand" style={{ width: `${b.progress * 100}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
