import { cn } from "@/lib/utils";

/**
 * Stands in for an amount the member chose to hide: slanted ribbon shapes in the
 * Auren logo's pink→purple→indigo gradient, sized to the surrounding text.
 */
export function HiddenAmount({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <span role="img" aria-label="Hidden" className={cn("hidden-amount inline-flex items-center gap-[0.16em] align-middle", className)}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          aria-hidden
          style={{ animationDelay: `${i * 90}ms` }}
          className="hidden-amount__ribbon h-[0.62em] w-[0.36em] -skew-x-[22deg] rounded-[0.12em] bg-gradient-to-br from-[#ff8af0] via-brand to-[#4f2bd6] shadow-[0_0_0.5em_-0.1em] shadow-brand/60"
        />
      ))}
    </span>
  );
}
