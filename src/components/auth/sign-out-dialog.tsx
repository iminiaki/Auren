"use client";

import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";

import { useAuth } from "@/components/auth-context";
import { t } from "@/lib/auth-messages";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { sileo } from "sileo";

/** Asks before signing out, so a stray tap doesn't end the session. */
export function SignOutDialog({
  open,
  onOpenChange,
  onSignedOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Runs after the session has ended, e.g. to leave a members-only page. */
  onSignedOut?: () => void;
}) {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await logout();
      onOpenChange(false);
      onSignedOut?.();
            sileo.success({ title: t("auth.signedOut") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <span className="mb-2 flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <LogOut className="size-5" />
          </span>
          <DialogTitle>{t("auth.signOutTitle")}</DialogTitle>
          <DialogDescription>{t("auth.signOutBody")}</DialogDescription>
        </DialogHeader>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {t("auth.cancel")}
          </Button>
          <Button type="button" variant="destructive" disabled={busy} onClick={() => void confirm()} autoFocus>
            {busy ? (
              <Loader2 className="animate-spin" />
            ) : null}
            {busy ? t("auth.signingOut") : t("auth.signOut")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
