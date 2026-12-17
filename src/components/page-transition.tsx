"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AurenMark } from "@/components/auren-mark";

type Phase = "idle" | "cover" | "reveal";

/** Matches pt-curtain-in in globals.css: navigate once the page is covered. */
const CURTAIN_IN_MS = 460;
/** Shortest time the logo stays on screen, so the motion can finish. */
const MIN_COVER_MS = 1000;
/** Matches pt-curtain-out in globals.css. */
const REVEAL_MS = 650;
/** Give up waiting if a navigation never lands (offline, error). */
const MAX_COVER_MS = 8000;

/** Is this click a plain, same-site navigation to another page? */
function targetUrl(e: MouseEvent): URL | null {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.dataset.noTransition !== undefined) {
    return null;
  }
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  // The staff panel is a separate app; same-page and hash links aren't page changes.
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) return null;
  if (url.pathname === window.location.pathname) return null;
  return url;
}

/**
 * Full-screen curtain with the Auren ribbon assembling itself, played while the
 * next page loads. Starts on internal link clicks and lifts once the new route
 * has rendered. Skipped for people who prefer reduced motion.
 */
export function PageTransition() {
  const pathname = usePathname();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const coverStart = useRef(0);
  const pending = useRef<string | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const reveal = (delay: number) => {
    clearTimers();
    timers.current.push(
      window.setTimeout(() => {
        pending.current = null;
        setPhase("reveal");
        timers.current.push(window.setTimeout(() => setPhase("idle"), REVEAL_MS));
      }, Math.max(0, delay)),
    );
  };

  // Start the curtain on link clicks.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onClick = (e: MouseEvent) => {
      if (reduced.matches) return;
      const url = targetUrl(e);
      if (!url) return;
      // Hold the navigation (next/link skips prevented clicks) until the
      // curtain covers the old page, so the new one never flashes underneath.
      e.preventDefault();
      clearTimers();
      pending.current = url.pathname;
      coverStart.current = performance.now();
      setPhase("cover");
      timers.current.push(window.setTimeout(() => router.push(url.pathname + url.search + url.hash), CURTAIN_IN_MS));
      // Safety net: never leave the page covered.
      timers.current.push(window.setTimeout(() => reveal(0), MAX_COVER_MS));
    };
    // Capture phase, so this runs before next/link's own click handler.
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lift it once the new route is on screen.
  useEffect(() => {
    if (!pending.current) return;
    reveal(MIN_COVER_MS - (performance.now() - coverStart.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (phase === "idle") return null;

  return (
    <div className="page-transition" data-phase={phase} role="status" aria-live="polite">
      <span className="sr-only">Loading page</span>
      <div className="page-transition__glow" aria-hidden />
      <div className="page-transition__mark">
        <AurenMark className="h-auto w-full" />
        <div className="page-transition__bar" aria-hidden />
      </div>
    </div>
  );
}
