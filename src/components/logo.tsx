import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span className="grid size-7 place-items-center rounded-lg bg-brand text-brand-foreground shadow-sm shadow-brand/30">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
          <path d="M5 7h14M12 7v12" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-lg">Tokena</span>
    </Link>
  );
}
