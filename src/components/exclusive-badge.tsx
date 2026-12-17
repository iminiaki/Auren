import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marks a token that is listed only on Auren. */
export function ExclusiveBadge({ size = "default", className }: { size?: "sm" | "default"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-brand to-[oklch(0.55_0.22_280)] font-medium whitespace-nowrap text-brand-foreground shadow-sm shadow-brand/30",
        size === "sm" ? "h-4 px-1.5 text-[10px] [&>svg]:size-2.5" : "h-6 px-2.5 text-xs [&>svg]:size-3.5",
        className,
      )}
    >
      <Sparkles aria-hidden />
      Exclusive
    </span>
  );
}
