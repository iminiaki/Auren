"use client";

import { useState } from "react";
import { BadgeCheck, CircleAlert, KeyRound, Loader2, Mail, Smartphone } from "lucide-react";

import { useAuth } from "@/components/auth-context";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { OtpForm } from "@/components/auth/otp-form";
import { PasswordInput } from "@/components/auth/password-input";
import { t } from "@/lib/auth-messages";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { sileo } from "sileo";
import { PasswordFeedback, validateNewPassword, type NewPasswordErrors } from "@/components/auth/password-feedback";

function Status({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={
        ok
          ? "inline-flex items-center gap-1 rounded-full bg-green-600/10 px-2 py-0.5 text-[11px] font-medium text-green-700 dark:text-green-400"
          : "inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400"
      }
    >
      {ok ? <BadgeCheck className="size-3" /> : <CircleAlert className="size-3" />}
      {label}
    </span>
  );
}

/** Email status, verified mobile (SMS code) and password: the ways this member can sign in. */
export function AccountSecurity() {
  const { user, otpAvailable, attachPhone, setPassword } = useAuth();
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<NewPasswordErrors & { current?: string }>({});
  const [submitted, setSubmitted] = useState(false);

  if (!user) return null;

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors: NewPasswordErrors & { current?: string } = validateNewPassword({
      password: next,
      confirm,
      current: user.hasPassword ? current : undefined,
    });
    if (user.hasPassword && !current) errors.current = t("auth.err.password_required");
    setSubmitted(true);
    setFieldErrors(errors);
    setError(null);
    if (errors.current || errors.password || errors.confirm) return;
    setBusy(true);
    setError(null);
    try {
      await setPassword(next, user.hasPassword ? current : undefined);
      sileo.success({ title: t("auth.passwordSaved") });
      setPasswordOpen(false);
    } catch (err) {
      const code = err && typeof err === "object" && "code" in err ? String(err.code) : "";
      // Show server-side rule failures next to the field they belong to.
      if (code === "current_password_wrong") setFieldErrors({ current: authErrorMessage(err) });
      else if (code.startsWith("password_")) setFieldErrors({ password: authErrorMessage(err) });
      else setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h2 className="text-xl font-semibold">{t("auth.security")}</h2>
      <Card className="py-0">
        <CardContent className="divide-y p-0">
          <div className="flex items-start gap-3 p-5">
            <Mail className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium">{t("auth.email")}</p>
                <Status ok={user.emailVerified} label={user.emailVerified ? t("auth.verified") : t("auth.notVerified")} />
              </div>
              <p dir="ltr" className="truncate text-sm text-muted-foreground">
                {user.email}
              </p>
              {!user.emailVerified ? <p className="text-xs text-muted-foreground">{t("auth.emailUnverifiedHint")}</p> : null}
            </div>
          </div>

          <div className="flex items-start gap-3 p-5">
            <Smartphone className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium">{t("auth.mobile")}</p>
                {user.phone ? <Status ok label={t("auth.verified")} /> : null}
              </div>
              <p className="text-sm text-muted-foreground">
                {user.phone ? <span dir="ltr">{user.phone}</span> : t("auth.noMobile")}
              </p>
              <p className="text-xs text-muted-foreground">{t("auth.mobileHint")}</p>
            </div>
            {otpAvailable ? (
              <Button variant="outline" size="sm" className="shrink-0" onClick={() => setPhoneOpen(true)}>
                {user.phone ? t("auth.changeMobile") : t("auth.addMobile")}
              </Button>
            ) : null}
          </div>

          <div className="flex items-start gap-3 p-5">
            <KeyRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-medium">{t("auth.password")}</p>
              <p className="text-sm text-muted-foreground">
                {user.hasPassword ? t("auth.passwordSet") : t("auth.passwordNotSet")}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setCurrent("");
                setNext("");
                setConfirm("");
                setError(null);
                setFieldErrors({});
                setSubmitted(false);
                setPasswordOpen(true);
              }}
            >
              {user.hasPassword ? t("auth.changePassword") : t("auth.setPassword")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={phoneOpen} onOpenChange={setPhoneOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{user.phone ? t("auth.changeMobile") : t("auth.addMobile")}</DialogTitle>
          </DialogHeader>
          {phoneOpen ? (
            <OtpForm
              idPrefix="attach-otp"
              submitLabel={t("auth.verify")}
              onVerify={async (phone, code) => {
                await attachPhone(phone, code);
                sileo.success({ title: t("auth.mobileSaved") });
                setPhoneOpen(false);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={passwordOpen} onOpenChange={setPasswordOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{user.hasPassword ? t("auth.changePassword") : t("auth.setPassword")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={savePassword} noValidate className="grid gap-4">
            {user.hasPassword ? (
              <div className="grid gap-2">
                <Label htmlFor="security-current">{t("auth.currentPassword")}</Label>
                <PasswordInput
                  id="security-current"
                  autoComplete="current-password"
                  value={current}
                  onChange={(value) => {
                    setCurrent(value);
                    setFieldErrors((e) => ({ ...e, current: undefined }));
                  }}
                  invalid={Boolean(fieldErrors.current)}
                />
                {fieldErrors.current ? <p className="text-xs text-destructive">{fieldErrors.current}</p> : null}
              </div>
            ) : null}
            <div className="grid gap-2">
              <Label htmlFor="security-new">{t("auth.newPassword")}</Label>
              <PasswordInput
                id="security-new"
                autoComplete="new-password"
                value={next}
                onChange={(value) => {
                  setNext(value);
                  setFieldErrors((e) => ({ ...e, password: undefined }));
                }}
                invalid={Boolean(fieldErrors.password)}
                describedBy="security-password-rules"
              />
              {fieldErrors.password ? <p className="text-xs text-destructive">{fieldErrors.password}</p> : null}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="security-confirm">{t("auth.confirmPassword")}</Label>
              <PasswordInput
                id="security-confirm"
                autoComplete="new-password"
                value={confirm}
                onChange={(value) => {
                  setConfirm(value);
                  setFieldErrors((e) => ({ ...e, confirm: undefined }));
                }}
                invalid={Boolean(fieldErrors.confirm)}
              />
              {fieldErrors.confirm ? <p className="text-xs text-destructive">{fieldErrors.confirm}</p> : null}
            </div>
            <PasswordFeedback
              id="security-password-rules"
              password={next}
              confirm={confirm}
              current={user.hasPassword && current ? current : undefined}
              touched={submitted}
            />
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button type="submit" className="h-11" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {t("auth.save")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
