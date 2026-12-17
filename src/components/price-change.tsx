import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/format";

/** Percentage change coloured by direction. `variant="pill"` adds a tinted background. */
export function PriceChange({
  value,
  variant = "text",
  className,
}: {
  value: number | null | undefined;
  variant?: "text" | "pill";
  className?: string;
}) {
  if (value == null || !Number.isFinite(value)) {
    return <span className={cn("text-muted-foreground tabular-nums", className)}>—</span>;
  }
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-medium tabular-nums",
        up ? "text-success" : "text-destructive",
        variant === "pill" &&
          (up ? "bg-success/12" : "bg-destructive/12") + " rounded-md px-1.5 py-0.5",
        className
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="sr-only">{up ? "Up" : "Down"}</span>
      {formatPercent(Math.abs(value), false)}
    </span>
  );
}
