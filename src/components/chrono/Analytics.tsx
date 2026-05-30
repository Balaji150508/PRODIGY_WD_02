import { type Analytics, formatTime } from "@/lib/chrono-store";
import { Flame, Clock, Trophy, Target, TrendingUp } from "lucide-react";

export function AnalyticsPanel({ a }: { a: Analytics }) {
  const max = Math.max(1, ...a.byDay.map((d) => d.ms));
  const stats = [
    { icon: Clock, label: "Today", value: formatTime(a.todayMs, false), accent: "from-grad-from to-grad-via" },
    { icon: TrendingUp, label: "This week", value: formatTime(a.weekMs, false) },
    { icon: Trophy, label: "Longest", value: formatTime(a.longestMs, false) },
    { icon: Flame, label: "Streak", value: `${a.streakDays}d` },
  ];
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="glass rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-2">
              <s.icon className="size-3.5" /> {s.label}
            </div>
            <div className="font-mono num-tabular text-2xl font-bold text-gradient">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="glass-strong rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-semibold text-lg">Weekly focus</h3>
            <p className="text-xs text-muted-foreground">Time tracked across the last 7 days</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Sessions</div>
            <div className="font-mono font-bold">{a.totalSessions}</div>
          </div>
        </div>
        <div className="flex items-end gap-3 h-40">
          {a.byDay.map((d) => {
            const h = (d.ms / max) * 100;
            return (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-2">
                <div className="relative w-full flex-1 flex items-end">
                  <div
                    className="w-full rounded-lg bg-brand transition-all duration-700 ease-out"
                    style={{ height: `${Math.max(4, h)}%`, opacity: d.ms ? 1 : 0.25 }}
                    title={formatTime(d.ms, false)}
                  />
                </div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{d.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass rounded-2xl p-5 flex items-center gap-4">
        <div className="size-12 rounded-xl bg-brand grid place-items-center glow">
          <Target className="size-6 text-primary-foreground" />
        </div>
        <div className="flex-1">
          <div className="font-semibold">Average session</div>
          <div className="text-sm text-muted-foreground">Across all recorded sessions</div>
        </div>
        <div className="font-mono num-tabular text-xl font-bold">{formatTime(a.avgSessionMs, false)}</div>
      </div>
    </div>
  );
}
