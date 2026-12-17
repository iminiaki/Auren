import { cn } from "@/lib/utils";

/** Lightweight SVG sparkline for table rows. */
export function Sparkline({
  data,
  width = 120,
  height = 36,
  className,
  stretch = false,
}: {
  data?: number[] | null;
  width?: number;
  height?: number;
  className?: string;
  /** Fill the container instead of keeping the aspect ratio. */
  stretch?: boolean;
}) {
  if (!data || data.length < 2) {
    return <div style={{ width, height }} className={cn("text-muted-foreground", className)} aria-hidden />;
  }
  // Downsample to ~40 points to keep the DOM light.
  const step = Math.max(1, Math.floor(data.length / 40));
  const pts = data.filter((_, i) => i % step === 0 || i === data.length - 1);
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const range = max - min || 1;
  const x = (i: number) => (i / (pts.length - 1)) * width;
  const y = (v: number) => height - 2 - ((v - min) / range) * (height - 4);
  const line = pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const up = pts[pts.length - 1] >= pts[0];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio={stretch ? "none" : undefined}
      className={cn(up ? "text-success" : "text-destructive", className)}
      aria-hidden
    >
      <path d={`${line} L${width},${height} L0,${height} Z`} fill="currentColor" opacity={0.08} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
