import { useMemo } from "react";

export function Particles({ count = 24 }: { count?: number }) {
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 2 + Math.random() * 5,
        duration: 14 + Math.random() * 22,
        delay: Math.random() * -30,
        drift: (Math.random() - 0.5) * 200,
        opacity: 0.2 + Math.random() * 0.5,
      })),
    [count]
  );
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
      {particles.map((p) => (
        <span
          key={p.id}
          className="particle absolute rounded-full bg-brand"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            // @ts-expect-error css var
            "--drift": `${p.drift}px`,
            filter: "blur(0.5px)",
          }}
        />
      ))}
    </div>
  );
}
