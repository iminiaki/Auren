"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { sileo } from "sileo";

import { useAuth } from "@/components/auth-context";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Adds or removes a coin from the member's watchlist; sends signed-out visitors to sign in. */
export function useWatchlist() {
  const { user, updateProfile } = useAuth();
  const list = user?.watchlist ?? [];
  const toggle = async (id: string) => {
    const next = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
    await updateProfile({ watchlist: next });
    return next.includes(id);
  };
  return { list, has: (id: string) => list.includes(id), toggle, signedIn: Boolean(user) };
}

export function WatchlistButton({ id, name, className }: { id: string; name: string; className?: string }) {
  const { has, toggle, signedIn } = useWatchlist();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const on = has(id);

  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={on}
      disabled={busy}
      className={cn("gap-1.5", className)}
      onClick={async () => {
        if (!signedIn) {
          router.push(`/auth/login?next=${encodeURIComponent(`/token/${id}`)}`);
          return;
        }
        setBusy(true);
        try {
          const added = await toggle(id);
          sileo.success({ title: added ? `${name} added to your watchlist` : `${name} removed from your watchlist` });
        } catch (err) {
          sileo.error({ title: authErrorMessage(err) });
        } finally {
          setBusy(false);
        }
      }}
    >
      <Star className={cn("size-4", on && "fill-amber-400 text-amber-400")} />
      {on ? "Watching" : "Watch"}
    </Button>
  );
}
