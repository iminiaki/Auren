"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, KeyRound, MessageSquareText, UserRound } from "lucide-react";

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
import { parseIdentifier } from "@/lib/customer-identity";

type Method = "password" | "otp";

function LoginPageContent() {
  const { login, verifyOtp, otpAvailable, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));

  const [method, setMethod] = useState<Method>("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ ticket: string; phone: string } | null>(null);

  const goOn = () => router.replace(next || "/account");

  useEffect(() => {
    if (!isLoading && isAuthenticated) goOn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isAuthenticated]);


  const submitPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!parseIdentifier(identifier)) {
      setError(t("auth.err.invalid_identifier"));
      return;
    }
    if (!password) {
      setError(t("auth.err.password_required"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(identifier, password);
      goOn();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (pending) {
    return (
      <>
        <AuthShell title={t("auth.signupTitle")} hint={t("auth.signupHint")}>
          <CompleteProfileForm ticket={pending.ticket} phone={pending.phone} onDone={goOn} />
        </AuthShell>
      </>
    );
  }

  return (
    <>
      <AuthShell
        title={t("auth.loginTitle")}
        hint={t("auth.loginHint")}
        footer={
          <>
            {t("auth.newHere")}{" "}
            <Link
              href={next ? `/auth/signup?next=${encodeURIComponent(next)}` : "/auth/signup"}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {t("auth.createAccount")}
            </Link>
          </>
        }
      >
        {otpAvailable ? (
          <AuthTabs<Method>
            label={t("auth.method")}
            value={method}
            onChange={(value) => {
              setMethod(value);
              setError(null);
            }}
            options={[
              { value: "otp", label: t("auth.withCode"), icon: <MessageSquareText className="size-4" /> },
              { value: "password", label: t("auth.withPassword"), icon: <KeyRound className="size-4" /> },
            ]}
          />
        ) : null}

        {method === "otp" && otpAvailable ? (
          <OtpForm
            idPrefix="login-otp"
            submitLabel={t("auth.signIn")}
            onVerify={async (phone, code) => {
              const result = await verifyOtp(phone, code);
              if (result.status === "needs_profile") setPending({ ticket: result.ticket, phone: result.phone });
              else goOn();
            }}
          />
        ) : (
          <form onSubmit={submitPassword} noValidate className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="login-identifier">{t("auth.identifier")}</Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="login-identifier"
                  dir="ltr"
                  autoComplete="username"
                  placeholder={t("auth.identifierPlaceholder")}
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setError(null);
                  }}
                  className="h-11 px-10"
                  autoFocus
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="login-password">{t("auth.password")}</Label>
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                placeholder={t("auth.passwordPlaceholder")}
                value={password}
                onChange={(value) => {
                  setPassword(value);
                  setError(null);
                }}
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {busy ? t("auth.signingIn") : t("auth.signIn")}
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">{t("auth.terms")}</p>
      </AuthShell>
    </>
  );
}

export default function LoginPage() {
  // useSearchParams needs a Suspense boundary so the rest of the page can be prerendered.
  return (
    <Suspense>
      <LoginPageContent />
    </Suspense>
  );
}
