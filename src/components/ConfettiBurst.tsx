import { useMemo } from "react";

interface ConfettiBurstProps {
  active: boolean;
  count?: number;
}

const COLORS = [
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#10b981", // emerald
  "#ec4899", // pink
  "#8b5cf6", // violet
  "#06b6d4", // cyan
];

/**
 * Lightweight GPU-accelerated confetti celebration overlay.
 */
export function ConfettiBurst({ active, count = 36 }: ConfettiBurstProps) {
  const pieces = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => {
      const left = ((idx * 29 + 7) % 96) + 2;
      const delay = ((idx * 37) % 450) / 1000;
      const duration = 1.65 + ((idx * 53) % 100) / 90;
      const dx = ((idx % 2 === 0 ? 1 : -1) * (16 + ((idx * 19) % 44)));
      const rot = (idx % 2 === 0 ? 1 : -1) * (360 + ((idx * 71) % 360));
      const size = 7 + (idx % 5);
      const color = COLORS[idx % COLORS.length];
      const shape = idx % 3; // 0: pill, 1: circle, 2: diamond

      return { idx, left, delay, duration, dx, rot, size, color, shape };
    });
  }, [count]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[60] pointer-events-none overflow-hidden"
    >
      {pieces.map((p) => (
        <span
          key={p.idx}
          style={
            {
              left: `${p.left}%`,
              top: "-16px",
              width: p.shape === 0 ? `${p.size * 1.4}px` : `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              borderRadius: p.shape === 1 ? "9999px" : p.shape === 0 ? "3px" : "2px",
              "--confetti-dx": `${p.dx}px`,
              "--confetti-rot": `${p.rot}deg`,
              animation: `nabiji-confetti-fall ${p.duration}s cubic-bezier(0.22, 1, 0.36, 1) ${p.delay}s both`,
            } as React.CSSProperties
          }
          className="absolute block shadow-xs"
        />
      ))}
    </div>
  );
}
