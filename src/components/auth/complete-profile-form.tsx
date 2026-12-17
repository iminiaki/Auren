"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { useAuth } from "@/components/auth-context";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { PasswordInput } from "@/components/auth/password-input";
import { t } from "@/lib/auth-messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isValidEmail } from "@/lib/customer-identity";
import { PasswordFeedback, validateNewPassword, type NewPasswordErrors } from "@/components/auth/password-feedback";

/** Last step after a new mobile number is verified: name, email and an optional password. */
export function CompleteProfileForm({
  ticket,
  phone,
  onDone,
}: {
  ticket: string;
  phone: string;
  onDone: () => void;
}) {
  const { signup } = useAuth();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<NewPasswordErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shownPhone = phone;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = !firstName.trim()
      ? "first_name_required"
      : !lastName.trim()
        ? "last_name_required"
        : !isValidEmail(email)
          ? "invalid_email"
          : null;
    const nextPasswordErrors = validateNewPassword({ password, confirm, optional: true });
    setSubmitted(true);
    setPasswordErrors(nextPasswordErrors);
    if (nextPasswordErrors.password || nextPasswordErrors.confirm) {
      setError(null);
      return;
    }
    if (problem) {
      setError(authErrorMessage(problem));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signup({ firstName, lastName, email, password: password || undefined, ticket });
      onDone();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div className="rounded-xl bg-muted/60 px-4 py-3 text-sm">
        <p className="font-medium">{t("auth.completeTitle")}</p>
        <p className="mt-1 text-muted-foreground">{t("auth.completeHint", { phone: shownPhone })}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="complete-first">{t("auth.firstName")}</Label>
          <Input id="complete-first" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="h-11" autoFocus />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="complete-last">{t("auth.lastName")}</Label>
          <Input id="complete-last" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className="h-11" />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="complete-email">{t("auth.email")}</Label>
        <Input
          id="complete-email"
          type="email"
          dir="ltr"
          autoComplete="email"
          placeholder={t("auth.emailPlaceholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-11"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="complete-password" className="justify-between">
          <span>{t("auth.passwordOptional")}</span>
          <span className="text-xs font-normal text-muted-foreground">{t("auth.optional")}</span>
        </Label>
        <PasswordInput
          id="complete-password"
          autoComplete="new-password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            setPasswordErrors((current) => ({ ...current, password: undefined }));
          }}
          invalid={Boolean(passwordErrors.password)}
          describedBy={password ? "complete-password-rules" : undefined}
        />
        {passwordErrors.password ? <p className="text-xs text-destructive">{passwordErrors.password}</p> : null}
        {!password && !confirm ? <p className="text-xs text-muted-foreground">{t("auth.passwordOptionalHint")}</p> : null}
      </div>
      {password || confirm ? (
        <div className="grid gap-2">
          <Label htmlFor="complete-confirm">{t("auth.confirmPassword")}</Label>
          <PasswordInput
            id="complete-confirm"
            autoComplete="new-password"
            value={confirm}
            onChange={(value) => {
              setConfirm(value);
              setPasswordErrors((current) => ({ ...current, confirm: undefined }));
            }}
            invalid={Boolean(passwordErrors.confirm)}
          />
          {passwordErrors.confirm ? <p className="text-xs text-destructive">{passwordErrors.confirm}</p> : null}
          <PasswordFeedback id="complete-password-rules" password={password} confirm={confirm} touched={submitted} />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : null}
        {busy ? t("auth.creating") : t("auth.create")}
      </Button>
    </form>
  );
}
