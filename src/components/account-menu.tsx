"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, LayoutDashboard, LogOut, Settings, Star, User2, UserRound, Wallet } from "lucide-react";

import { useAuth } from "@/components/auth-context";
import { SignOutDialog } from "@/components/auth/sign-out-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** Account button at the right of the header: sign-in link when signed out, a menu when signed in. */
export function AccountMenu() {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();
  const [signOutOpen, setSignOutOpen] = useState(false);

  if (!user) {
    const next = pathname && pathname !== "/" && !pathname.startsWith("/auth") ? `?next=${encodeURIComponent(pathname)}` : "";
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" asChild aria-label="Sign in" className={isLoading ? "opacity-60" : undefined}>
            <Link href={`/auth/login${next}`}>
              <User2 className="size-5" />
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Sign in</TooltipContent>
      </Tooltip>
    );
  }

  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || "Your account";
  const initials =
    [user.firstName, user.lastName]
      .map((part) => part?.trim().charAt(0) ?? "")
      .join("")
      .toUpperCase() || user.email?.charAt(0).toUpperCase();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Account menu" className="relative">
            <User2 className="size-5" />
            <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand ring-2 ring-background" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="flex items-center gap-3 py-2 font-normal">
            <Avatar size="lg">
              <AvatarFallback className="bg-gradient-to-br from-brand to-[oklch(0.45_0.2_280)] font-medium text-brand-foreground">
                {initials || <User2 className="size-5" />}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email || user.phone}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/account">
              <LayoutDashboard /> Dashboard
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account?tab=wallet">
              <Wallet /> Wallet
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account?tab=trade">
              <ArrowLeftRight /> Trade
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account?tab=watchlist">
              <Star /> Watchlist
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/account?tab=profile">
              <UserRound /> Profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/account?tab=settings">
              <Settings /> Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setSignOutOpen(true)}>
            <LogOut /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
    </>
  );
}
