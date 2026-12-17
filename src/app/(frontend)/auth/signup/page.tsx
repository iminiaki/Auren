"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Mail, Smartphone } from "lucide-react";

import { useAuth } from "@/components/auth-context";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { AuthShell, AuthTabs, safeNext } from "@/components/auth/auth-shell";
import { CompleteProfileForm } from "@/components/auth/complete-profile-form";
import { OtpForm } from "@/components/auth/otp-form";
import { PasswordInput } from "@/components/auth/password-input";
import Link from "next/link";
import { t } from "@/lib/auth-messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isValidEmail } from "@/lib/customer-identity";
import { PasswordFeedback, validateNewPassword } from "@/components/auth/password-feedback";

type Method = "mobile" | "email";
type FieldKey = "firstName" | "lastName" | "email" | "password" | "confirm";

function SignupPageContent() {
  const { signup, verifyOtp, otpAvailable, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));

  const [method, setMethod] = useState<Method>("email");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState<{ ticket: string; phone: string } | null>(null);

  const goOn = () => router.replace(next || "/account");

  useEffect(() => {
    if (!isLoading && isAuthenticated && !pending) goOn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isAuthenticated]);


  const set = (key: FieldKey, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setError(null);
  };

  const submitEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Partial<Record<FieldKey, string>> = {};
    if (!form.firstName.trim()) nextErrors.firstName = t("auth.err.first_name_required");
    if (!form.lastName.trim()) nextErrors.lastName = t("auth.err.last_name_required");
    if (!isValidEmail(form.email)) nextErrors.email = t("auth.err.invalid_email");
    Object.assign(nextErrors, validateNewPassword({ password: form.password, confirm: form.confirm }));
    setSubmitted(true);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    try {
      await signup({ firstName: form.firstName, lastName: form.lastName, email: form.email, password: form.password });
      goOn();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const footer = (
    <>
      {t("auth.haveAccount")}{" "}
      <Link
        href={next ? `/auth/login?next=${encodeURIComponent(next)}` : "/auth/login"}
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        {t("auth.signIn")}
      </Link>
    </>
  );

  if (pending) {
    return (
      <>
        <AuthShell title={t("auth.signupTitle")} hint={t("auth.signupHint")} footer={footer}>
          <CompleteProfileForm ticket={pending.ticket} phone={pending.phone} onDone={goOn} />
        </AuthShell>
      </>
    );
  }

  const fieldError = (key: FieldKey) =>
    errors[key] ? (
      <p id={`signup-${key}-error`} className="text-xs text-destructive">
        {errors[key]}
      </p>
    ) : null;

  return (
    <>
      <AuthShell title={t("auth.signupTitle")} hint={t("auth.signupHint")} footer={footer}>
        {otpAvailable ? (
          <AuthTabs<Method>
            label={t("auth.method")}
            value={method}
            onChange={(value) => {
              setMethod(value);
              setError(null);
            }}
            options={[
              { value: "mobile", label: t("auth.mobile"), icon: <Smartphone className="size-4" /> },
              { value: "email", label: t("auth.email"), icon: <Mail className="size-4" /> },
            ]}
          />
        ) : null}

        {method === "mobile" && otpAvailable ? (
          <OtpForm
            idPrefix="signup-otp"
            submitLabel={t("auth.verify")}
            onVerify={async (phone, code) => {
              // An existing number simply signs in; a new one continues to the details step.
              const result = await verifyOtp(phone, code);
              if (result.status === "needs_profile") setPending({ ticket: result.ticket, phone: result.phone });
              else goOn();
            }}
          />
        ) : (
          <form onSubmit={submitEmail} noValidate className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="signup-firstName">{t("auth.firstName")}</Label>
                <Input
                  id="signup-firstName"
                  autoComplete="given-name"
                  value={form.firstName}
                  onChange={(e) => set("firstName", e.target.value)}
                  aria-invalid={Boolean(errors.firstName) || undefined}
                  className="h-11"
                  autoFocus
                />
                {fieldError("firstName")}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="signup-lastName">{t("auth.lastName")}</Label>
                <Input
                  id="signup-lastName"
                  autoComplete="family-name"
                  value={form.lastName}
                  onChange={(e) => set("lastName", e.target.value)}
                  aria-invalid={Boolean(errors.lastName) || undefined}
                  className="h-11"
                />
                {fieldError("lastName")}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signup-email">{t("auth.email")}</Label>
              <Input
                id="signup-email"
                type="email"
                dir="ltr"
                autoComplete="email"
                placeholder={t("auth.emailPlaceholder")}
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                aria-invalid={Boolean(errors.email) || undefined}
                className="h-11"
              />
              {fieldError("email")}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signup-password">{t("auth.password")}</Label>
              <PasswordInput
                id="signup-password"
                autoComplete="new-password"
                value={form.password}
                onChange={(value) => set("password", value)}
                invalid={Boolean(errors.password)}
                describedBy={`signup-password-rules${errors.password ? " signup-password-error" : ""}`}
              />
              {fieldError("password")}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="signup-confirm">{t("auth.confirmPassword")}</Label>
              <PasswordInput
                id="signup-confirm"
                autoComplete="new-password"
                value={form.confirm}
                onChange={(value) => set("confirm", value)}
                invalid={Boolean(errors.confirm)}
                describedBy={errors.confirm ? "signup-confirm-error" : undefined}
              />
              {fieldError("confirm")}
              <PasswordFeedback
                id="signup-password-rules"
                password={form.password}
                confirm={form.confirm}
                touched={submitted}
              />
            </div>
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
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">{t("auth.terms")}</p>
      </AuthShell>
    </>
  );
}

export default function SignupPage() {
  // useSearchParams needs a Suspense boundary so the rest of the page can be prerendered.
  return (
    <Suspense>
      <SignupPageContent />
    </Suspense>
  );
}
