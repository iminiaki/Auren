"use client";

import * as React from "react";

type HistoryPoint = { t: number; v: number };

type Props = {
  id: string;
  days?: number;
  className?: string;
};

export function PriceChart({ id, days = 30, className }: Props) {
  const [points, setPoints] = React.useState<HistoryPoint[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [hover, setHover] = React.useState<{ x: number; y: number; idx: number } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    setError(null);
    setPoints(null);
    fetch(`/api/history?id=${encodeURIComponent(id)}&days=${days}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then((json) => {
        if (cancelled) return;
        const pts = (json?.data?.points || []) as HistoryPoint[];
        setPoints(pts);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(String(e?.message || e));
      });
    return () => {
      cancelled = true;
    };
  }, [id, days]);

  const width = 800;
  const height = 320;
  const padding = 32;

  if (error) {
    return (
      <div className={className}>
        <div className="h-80 w-full rounded-lg bg-rose-500/10 flex items-center justify-center">
          <div className="text-sm text-rose-500">Failed to load chart</div>
        </div>
      </div>
    );
  }

  if (!points) {
    return (
      <div className={className}>
        <div className="h-80 w-full animate-pulse rounded-lg bg-muted/30" />
      </div>
    );
  }

  const xs = points.map((p) => p.t);
  const ys = points.map((p) => p.v);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const xScale = (t: number) =>
    padding + ((t - minX) / Math.max(1, maxX - minX)) * (width - padding * 2);
  const yScale = (v: number) =>
    height - padding - ((v - minY) / Math.max(1, maxY - minY)) * (height - padding * 2);

  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xScale(p.t)},${yScale(p.v)}`)
    .join(" ");

  // Mouse handling
  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = (e.target as SVGElement).closest("svg")!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    // invert x to find nearest index
    const ratio = (x - padding) / Math.max(1, width - padding * 2);
    const t = minX + ratio * (maxX - minX);
    let lo = 0, hi = points.length - 1;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (points[mid].t < t) lo = mid + 1; else hi = mid;
    }
    const idx = Math.min(points.length - 1, Math.max(0, lo));
    setHover({ x: xScale(points[idx].t), y: yScale(points[idx].v), idx });
  }

  function onLeave() {
    setHover(null);
  }

  const latest = points[points.length - 1];

  return (
    <div className={className}>
      <div className="mb-2 text-2xl font-semibold">${latest?.v?.toLocaleString(undefined, { maximumFractionDigits: 6 })}</div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height="100%"
        className="w-full h-80"
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        <rect x={0} y={0} width={width} height={height} fill="transparent" />
        <path d={d} fill="none" stroke="currentColor" strokeWidth={2} className="text-emerald-500" />
        {hover && (
          <g>
            <line x1={hover.x} x2={hover.x} y1={padding} y2={height - padding} className="text-muted-foreground/30" stroke="currentColor" strokeDasharray="4 4" />
            <circle cx={hover.x} cy={hover.y} r={4} className="text-emerald-500" fill="currentColor" />
          </g>
        )}
      </svg>
      {hover && (
        <div className="mt-2 text-sm text-muted-foreground">
          {new Date(points[hover.idx].t).toLocaleString()} — ${points[hover.idx].v.toLocaleString(undefined, { maximumFractionDigits: 6 })}
        </div>
      )}
    </div>
  );
}


