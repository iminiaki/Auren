"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeftRight, LayoutDashboard, LineChart, Star, Wallet } from "lucide-react";

import { useAuth } from "@/components/auth-context";
import { useStandalone } from "@/hooks/use-standalone";
import { cn } from "@/lib/utils";

/** Outer radius − padding = inner radius (concentric corners). */
const DECK_RADIUS = "1.75rem";
const DECK_PAD = "0.375rem";

type DeckId = "markets" | "wallet" | "trade" | "watchlist" | "account";

const ITEMS: { id: DeckId; href: string; label: string; icon: typeof Wallet }[] = [
  { id: "markets", href: "/", label: "Markets", icon: LineChart },
  { id: "wallet", href: "/account?tab=wallet", label: "Wallet", icon: Wallet },
  { id: "trade", href: "/account?tab=trade", label: "Trade", icon: ArrowLeftRight },
  { id: "watchlist", href: "/account?tab=watchlist", label: "Watchlist", icon: Star },
  { id: "account", href: "/account", label: "Account", icon: LayoutDashboard },
];

function useActive(): DeckId | null {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  if (pathname === "/" || pathname.startsWith("/token/")) return "markets";
  if (pathname !== "/account") return null;
  if (tab === "wallet" || tab === "trade" || tab === "watchlist") return tab;
  return "account";
}

function Deck() {
  const standalone = useStandalone();
  const active = useActive();

  return (
    <div
      data-app-deck
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 md:hidden"
      style={{
        // Home-screen app: sit near the physical bottom (home indicator overlays the gap).
        // Safari: keep clear of the home indicator.
        paddingBottom: standalone ? "0.9rem" : "max(0.75rem, env(safe-area-inset-bottom, 0px))",
      }}
    >
      <nav
        aria-label="App"
        style={{ borderRadius: DECK_RADIUS, padding: DECK_PAD }}
        className="pointer-events-auto mx-auto flex max-w-md items-stretch justify-between gap-1 border border-white/20 bg-background/55 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-2xl supports-[backdrop-filter]:bg-background/40 dark:border-white/10 dark:shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
      >
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const radius = `calc(${DECK_RADIUS} - ${DECK_PAD})`;

          if (item.id === "trade") {
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                style={{ borderRadius: radius }}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold text-white transition-[filter,transform] active:scale-95",
                  "bg-gradient-to-br from-[oklch(0.62_0.25_318)] via-brand to-[oklch(0.5_0.23_280)] shadow-[0_6px_18px_-6px] shadow-brand/60",
                  isActive && "ring-2 ring-brand/30 ring-offset-0",
                )}
              >
                <Icon className="size-5" strokeWidth={2.25} />
                {item.label}
              </Link>
            );
          }

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              style={{ borderRadius: radius }}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors",
                isActive ? "bg-foreground/10 text-foreground" : "text-muted-foreground active:bg-foreground/5",
              )}
            >
              <Icon className={cn("size-5", isActive && "text-brand")} strokeWidth={isActive ? 2.25 : 1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** Mobile bottom deck: shown to signed-in users so the site behaves like an app. */
export function AppDeck() {
  const { isAuthenticated } = useAuth();
  const pathname = usePathname();
  if (!isAuthenticated || pathname.startsWith("/auth")) return null;
  return (
    <Suspense>
      <Deck />
    </Suspense>
  );
}
