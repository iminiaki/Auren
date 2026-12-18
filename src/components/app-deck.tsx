"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowLeftRight, LayoutDashboard, LineChart, Star, Wallet } from "lucide-react";

import { useAuth } from "@/components/auth-context";
import { useStandalone } from "@/hooks/use-standalone";
import { cn } from "@/lib/utils";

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
        className="pointer-events-auto mx-auto flex w-fit items-center gap-1 rounded-full border border-foreground/[0.06] bg-background/70 p-1.5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.25)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 dark:border-white/[0.08] dark:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.7)]"
      >
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const isTrade = item.id === "trade";

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-label={item.label}
              title={item.label}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative grid size-11 place-items-center rounded-full transition-[color,background-color,transform] duration-200 active:scale-90",
                isTrade
                  ? "mx-1 bg-foreground text-background"
                  : isActive
                    ? "text-foreground"
                    : "text-muted-foreground/80 hover:text-foreground",
              )}
            >
              <Icon className="size-[1.3rem]" strokeWidth={isActive || isTrade ? 2.1 : 1.7} />
              {!isTrade ? (
                <span
                  aria-hidden
                  className={cn(
                    "absolute bottom-1 size-1 rounded-full bg-brand transition-[opacity,transform] duration-200",
                    isActive ? "scale-100 opacity-100" : "scale-0 opacity-0",
                  )}
                />
              ) : null}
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
