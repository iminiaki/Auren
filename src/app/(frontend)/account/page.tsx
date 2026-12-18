"use client";

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight, ChevronRight, LayoutDashboard, LogOut, Settings, Star, UserRound, Wallet } from "lucide-react";

import { Overview } from "@/components/account/overview";
import { ProfileTab } from "@/components/account/profile";
import { SettingsTab } from "@/components/account/settings";
import type { AccountTab } from "@/components/account/shared";
import { TradeTab } from "@/components/account/trade";
import { WalletTab } from "@/components/account/wallet";
import { WatchlistTab } from "@/components/account/watchlist";
import { useAuth } from "@/components/auth-context";
import { SignOutDialog } from "@/components/auth/sign-out-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useTransactions } from "@/hooks/use-exchange";
import { cn } from "@/lib/utils";

const TABS: { id: AccountTab; label: string; icon: typeof Wallet }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "wallet", label: "Wallet", icon: Wallet },
  { id: "trade", label: "Trade", icon: ArrowLeftRight },
  { id: "watchlist", label: "Watchlist", icon: Star },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "settings", label: "Settings", icon: Settings },
];

function AccountPageContent() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("tab");
  const activeTab: AccountTab = TABS.some((t) => t.id === requested) ? (requested as AccountTab) : "overview";
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { data: txs } = useTransactions();
  const pending = txs?.filter((t) => t.status === "pending").length ?? 0;

  const listRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !leaving) router.replace("/auth/login?next=/account");
  }, [isLoading, isAuthenticated, leaving, router]);

  // Slide the highlight to the active tab (desktop sidebar).
  useLayoutEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!el) return;
    const next = { top: el.offsetTop, height: el.offsetHeight };
    setPill((p) => (p && p.top === next.top && p.height === next.height ? p : next));
  }, [activeTab, user]);

  const navigate = (tab: AccountTab, params?: Record<string, string>) => {
    const q = new URLSearchParams({ tab, ...params });
    router.replace(`/account?${q.toString()}`, { scroll: false });
  };

  if (isLoading || !user) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 md:space-y-10 md:py-10 lg:px-8">
      <div className={cn("space-y-4", activeTab !== "overview" && "hidden md:block")}>
        <nav aria-label="Breadcrumb" className="hidden items-center md:flex gap-1.5 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRight className="size-3.5" />
          <span className="text-foreground">Account</span>
        </nav>
        <div className="space-y-1.5">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Dashboard</h1>
          <p className="text-muted-foreground">
            {user.firstName ? `Welcome back, ${user.firstName}.` : "Welcome back."} Here&apos;s your account at a glance.
          </p>
        </div>
      </div>

      <div className="md:grid md:grid-cols-[14rem_minmax(0,1fr)] md:items-start md:gap-x-12 lg:gap-x-16">
        <nav aria-label="Account sections" className="hidden border-b border-border/70 md:block md:sticky md:top-24 md:self-start md:border-0">
          <div
            ref={listRef}
            role="tablist"
            aria-orientation="vertical"
            className="relative -mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] md:mx-0 md:flex-col md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {pill ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 z-0 hidden rounded-full bg-foreground transition-[top,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:block"
                style={{ top: pill.top, height: pill.height }}
              />
            ) : null}
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              const count = tab.id === "watchlist" ? user.watchlist.length : tab.id === "wallet" ? pending : 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={(e) => {
                    navigate(tab.id);
                    if (window.matchMedia("(max-width: 767px)").matches) {
                      e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                    }
                  }}
                  className={cn(
                    "relative flex shrink-0 items-center gap-2 px-3 py-3.5 text-sm font-medium transition-colors duration-300",
                    "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                    "md:w-full md:justify-start md:gap-3 md:rounded-full md:px-4 md:py-2.5",
                    active ? "text-foreground md:text-background" : "text-muted-foreground hover:text-foreground md:hover:bg-muted",
                  )}
                >
                  <Icon className="relative z-10 size-4" strokeWidth={active ? 2.25 : 1.75} />
                  <span className="relative z-10">{tab.label}</span>
                  {count ? (
                    <span
                      className={cn(
                        "relative z-10 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold tabular-nums md:ml-auto",
                        active ? "bg-foreground text-background md:bg-background md:text-foreground" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {count}
                    </span>
                  ) : null}
                  {active ? (
                    <span aria-hidden className="absolute inset-x-0 bottom-0 z-10 mx-auto h-1 w-9 rounded-full bg-foreground md:hidden" />
                  ) : null}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSignOutOpen(true)}
              className={cn(
                "relative flex shrink-0 items-center gap-2 px-3 py-3.5 text-sm font-medium text-destructive transition-colors",
                "md:mt-2 md:w-full md:justify-start md:gap-3 md:rounded-full md:px-4 md:py-2.5 md:hover:bg-destructive/10",
              )}
            >
              <LogOut className="size-4" strokeWidth={1.75} />
              Sign out
            </button>
          </div>
        </nav>

        <div className="min-h-[400px] min-w-0 md:pt-1">
          <div key={activeTab} className="animate-in fade-in slide-in-from-bottom-1 duration-300">
            {activeTab === "overview" && <Overview onNavigate={navigate} />}
            {activeTab === "wallet" && <WalletTab action={searchParams.get("action")} onNavigate={navigate} />}
            {activeTab === "trade" && <TradeTab initialAsset={searchParams.get("asset")} onNavigate={navigate} />}
            {activeTab === "watchlist" && <WatchlistTab onNavigate={navigate} />}
            {activeTab === "profile" && <ProfileTab />}
            {activeTab === "settings" && <SettingsTab />}
          </div>
        </div>
      </div>

      <SignOutDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        onSignedOut={() => {
          setLeaving(true);
          router.replace("/");
        }}
      />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense>
      <AccountPageContent />
    </Suspense>
  );
}
