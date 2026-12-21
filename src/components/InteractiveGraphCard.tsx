import { useMemo, useState } from "react";
import { LineChart } from "lucide-react";
import type { VisualGraphConfig } from "../types";

interface InteractiveGraphCardProps {
  graph: VisualGraphConfig;
  revealRoots: boolean;
}

export function InteractiveGraphCard({ graph, revealRoots }: InteractiveGraphCardProps) {
  const [probeX, setProbeX] = useState(0);

  const { a, b, c, kind } = graph;

  const evalY = (x: number) => {
    if (kind === "quadratic") return a * x * x + b * x + c;
    return a * x + c;
  };

  // Compute domain centered around vertex for quadratic or around origin
  const { minX, maxX, roots } = useMemo(() => {
    if (kind === "quadratic" && Math.abs(a) > 1e-6) {
      const vx = -b / (2 * a);
      const disc = b * b - 4 * a * c;
      const foundRoots: number[] = [];
      if (disc >= 0) {
        const r1 = (-b - Math.sqrt(disc)) / (2 * a);
        const r2 = (-b + Math.sqrt(disc)) / (2 * a);
        foundRoots.push(Number(r1.toFixed(2)));
        if (Math.abs(r1 - r2) > 1e-3) foundRoots.push(Number(r2.toFixed(2)));
      }
      const center = Math.round(vx);
      return { minX: center - 5, maxX: center + 5, roots: foundRoots };
    }
    const foundRoots: number[] = [];
    if (Math.abs(a) > 1e-6) {
      foundRoots.push(Number((-c / a).toFixed(2)));
    }
    return { minX: -5, maxX: 5, roots: foundRoots };
  }, [a, b, c, kind]);

  const width = 420;
  const height = 220;
  const pad = 28;

  const samples = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const x = minX + ((maxX - minX) * i) / steps;
      pts.push({ x, y: evalY(x) });
    }
    return pts;
  }, [minX, maxX, a, b, c, kind]);

  const { minY, maxY } = useMemo(() => {
    const ys = samples.map((p) => p.y);
    let lo = Math.min(...ys, -2);
    let hi = Math.max(...ys, 2);
    const span = Math.max(4, hi - lo);
    lo -= span * 0.1;
    hi += span * 0.1;
    return { minY: lo, maxY: hi };
  }, [samples]);

  const toSvgX = (x: number) => pad + ((x - minX) / (maxX - minX)) * (width - pad * 2);
  const toSvgY = (y: number) => height - pad - ((y - minY) / (maxY - minY)) * (height - pad * 2);

  const pathD = samples
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${toSvgX(pt.x).toFixed(1)} ${toSvgY(pt.y).toFixed(1)}`)
    .join(" ");

  const clampedProbeX = Math.max(minX, Math.min(maxX, probeX));
  const probeY = evalY(clampedProbeX);
  const axisYZero = minY <= 0 && maxY >= 0 ? toSvgY(0) : null;
  const axisXZero = minX <= 0 && maxX >= 0 ? toSvgX(0) : null;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 animate-nabiji-pop nabiji-card-hover">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
          <LineChart className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>{graph.title || "ინტერაქტიული გრაფიკი"}</span>
        </div>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          x = {clampedProbeX.toFixed(1)} · y = {probeY.toFixed(2)}
        </span>
      </div>

      <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block">
          {/* Coordinate Axes */}
          {axisYZero !== null && (
            <line
              x1={pad}
              y1={axisYZero}
              x2={width - pad}
              y2={axisYZero}
              stroke="currentColor"
              className="text-slate-300 dark:text-slate-700"
              strokeWidth="1.5"
            />
          )}
          {axisXZero !== null && (
            <line
              x1={axisXZero}
              y1={pad}
              x2={axisXZero}
              y2={height - pad}
              stroke="currentColor"
              className="text-slate-300 dark:text-slate-700"
              strokeWidth="1.5"
            />
          )}

          {/* Curve */}
          <path
            d={pathD}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Discovered/Revealed Roots */}
          {revealRoots &&
            axisYZero !== null &&
            roots.map((r) => (
              <g key={r} className="animate-nabiji-pop">
                <circle cx={toSvgX(r)} cy={axisYZero} r="9" fill="#059669" opacity="0.2" />
                <circle cx={toSvgX(r)} cy={axisYZero} r="5.5" fill="#059669" />
                <text
                  x={toSvgX(r)}
                  y={axisYZero - 12}
                  textAnchor="middle"
                  className="fill-emerald-600 dark:fill-emerald-400 text-[11px] font-mono font-semibold"
                >
                  x={r}
                </text>
              </g>
            ))}

          {/* Interactive Probe Point */}
          <g>
            <circle
              cx={toSvgX(clampedProbeX)}
              cy={toSvgY(probeY)}
              r="10"
              fill={Math.abs(probeY) < 0.05 ? "#10b981" : "#f59e0b"}
              opacity="0.25"
            />
            <circle
              cx={toSvgX(clampedProbeX)}
              cy={toSvgY(probeY)}
              r="5.5"
              fill={Math.abs(probeY) < 0.05 ? "#059669" : "#d97706"}
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        </svg>
      </div>

      <div className="space-y-2">
        <div className="flex flex-col min-[420px]:flex-row min-[420px]:items-center justify-between gap-1 text-xs text-slate-600 dark:text-slate-400">
          <label htmlFor="graph-probe-slider">
            გადაადგილე წერტილი ({graph.xLabel || "x"}) y-ის მნიშვნელობის სანახავად
          </label>
          <span className="font-mono tabular-nums shrink-0 font-medium text-slate-800 dark:text-slate-200">
            {Math.abs(probeY) < 0.05 ? "y ≈ 0 (იპოვე ფესვი!)" : `y = ${probeY.toFixed(2)}`}
          </span>
        </div>
        <input
          id="graph-probe-slider"
          type="range"
          min={minX}
          max={maxX}
          step={0.5}
          value={clampedProbeX}
          onChange={(e) => setProbeX(Number(e.target.value))}
          className="w-full py-2 accent-amber-600 cursor-pointer"
        />
      </div>
    </div>
  );
}
