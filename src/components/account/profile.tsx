"use client";

import { useState } from "react";
import { BadgeCheck, Loader2, ShieldCheck } from "lucide-react";
import { sileo } from "sileo";

import { AccountSecurity } from "@/components/account-security";
import { SectionHeader } from "@/components/account/shared";
import { useAuth } from "@/components/auth-context";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { VERIFICATION_LEVELS } from "@/lib/exchange/assets";
import { t } from "@/lib/auth-messages";
import { cn } from "@/lib/utils";

export function ProfileTab() {
  const { user } = useAuth();
  if (!user) return null;
  const level = Number(user.verificationLevel);

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <SectionHeader title="Personal information" />
        <NameForm key={`${user.id}:${user.firstName}:${user.lastName}`} firstName={user.firstName} lastName={user.lastName} />
      </section>

      <section className="space-y-4">
        <SectionHeader title="Verification" description="Higher levels raise your daily withdrawal limit." />
        <Card>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-full bg-brand/10 text-brand">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <p className="font-medium">
                  {VERIFICATION_LEVELS[level]?.label ?? "Unverified"} · level {level}
                </p>
                <p className="text-sm text-muted-foreground">{VERIFICATION_LEVELS[level]?.hint}</p>
              </div>
            </div>
            <Progress value={(level / (VERIFICATION_LEVELS.length - 1)) * 100} className="h-1.5" />
            <ol className="grid gap-3 sm:grid-cols-3">
              {VERIFICATION_LEVELS.map((l) => {
                const done = Number(l.value) <= level;
                return (
                  <li
                    key={l.value}
                    className={cn("rounded-xl border p-3 text-sm", done ? "border-brand/40 bg-brand/5" : "border-border")}
                  >
                    <p className="flex items-center gap-1.5 font-medium">
                      {done ? <BadgeCheck className="size-4 text-brand" /> : null}
                      {l.label}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {l.withdrawDailyUsd ? `Withdraw up to $${l.withdrawDailyUsd.toLocaleString("en-US")}/day` : "No withdrawals"}
                    </p>
                  </li>
                );
              })}
            </ol>
            {level < VERIFICATION_LEVELS.length - 1 ? (
              <p className="text-sm text-muted-foreground">
                To move up a level, contact support from your registered email. Our team reviews your documents and upgrades
                your account.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <AccountSecurity />
      </section>
    </div>
  );
}

/** Name editor. Keyed by the saved name, so its fields reset whenever the account changes. */
function NameForm(props: { firstName: string; lastName: string }) {
  const { updateProfile } = useAuth();
  const [firstName, setFirstName] = useState(props.firstName);
  const [lastName, setLastName] = useState(props.lastName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = firstName.trim() !== props.firstName || lastName.trim() !== props.lastName;

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!firstName.trim()) {
      setError(t("auth.err.first_name_required"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateProfile({ firstName, lastName });
      sileo.success({ title: "Name updated" });
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent>
        <form onSubmit={save} noValidate className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="account-first">{t("auth.firstName")}</Label>
              <Input
                id="account-first"
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setError(null);
                }}
                className="h-11"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="account-last">{t("auth.lastName")}</Label>
              <Input
                id="account-last"
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="h-11"
              />
            </div>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div>
            <Button type="submit" disabled={busy || !dirty}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {t("auth.save")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
