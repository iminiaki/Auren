"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, Smartphone } from "lucide-react";

import { useAuth } from "@/components/auth-context";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { t } from "@/lib/auth-messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OTP_LENGTH, normalizeOtpPhone, toAsciiDigits } from "@/lib/customer-identity";

/**
 * Two steps: mobile number → 6-digit code. Sending, the resend countdown and error copy live here;
 * what a correct code does is up to the caller (`onVerify`), so login, sign-up and "add mobile"
 * on the profile all share it.
 */
export function OtpForm({
  idPrefix,
  submitLabel,
  onVerify,
}: {
  idPrefix: string;
  submitLabel: string;
  onVerify: (phone: string, code: string) => Promise<void>;
}) {
  const { requestOtp } = useAuth();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  const send = async (target: string) => {
    setBusy(true);
    setError(null);
    try {
      const { resendIn } = await requestOtp(target);
      setPhone(target);
      setCode("");
      setStep("code");
      setSecondsLeft(resendIn);
    } catch (err) {
      setError(authErrorMessage(err));
      if (err && typeof err === "object" && "retryIn" in err && typeof err.retryIn === "number") {
        setPhone(target);
        setStep("code");
        setSecondsLeft(err.retryIn);
      }
    } finally {
      setBusy(false);
    }
  };

  const submitPhone = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = normalizeOtpPhone(phoneInput);
    if (!normalized) {
      setError(t("auth.err.invalid_phone"));
      return;
    }
    void send(normalized);
  };

  const submitCode = async (event?: React.FormEvent, value = code) => {
    event?.preventDefault();
    if (value.length !== OTP_LENGTH || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onVerify(phone, value);
    } catch (err) {
      setError(authErrorMessage(err));
      setCode("");
      codeRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };


  if (step === "phone") {
    return (
      <form onSubmit={submitPhone} noValidate className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor={`${idPrefix}-phone`}>{t("auth.mobile")}</Label>
          <div className="relative">
            <Smartphone className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={`${idPrefix}-phone`}
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              placeholder={t("auth.mobilePlaceholder")}
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value);
                setError(null);
              }}
              aria-invalid={Boolean(error) || undefined}
              className="h-12 px-10 text-base tracking-wide"
              autoFocus
            />
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {busy ? t("auth.sending") : t("auth.sendCode")}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={submitCode} noValidate className="grid gap-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t("auth.codeSentTo", { phone })}
        </p>
        <button
          type="button"
          onClick={() => {
            setStep("phone");
            setError(null);
          }}
          className="inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          <ArrowLeft className="size-3.5" />
          {t("auth.changeNumber")}
        </button>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-code`}>{t("auth.code")}</Label>
        <Input
          ref={codeRef}
          id={`${idPrefix}-code`}
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={OTP_LENGTH}
          placeholder={"•".repeat(OTP_LENGTH)}
          value={code}
          onChange={(e) => {
            const value = toAsciiDigits(e.target.value).replace(/\D/g, "").slice(0, OTP_LENGTH);
            setCode(value);
            setError(null);
            // Submit automatically once all digits are in (typed, pasted or filled from the SMS).
            if (value.length === OTP_LENGTH && value !== code) void submitCode(undefined, value);
          }}
          aria-invalid={Boolean(error) || undefined}
          className="h-14 text-center font-mono text-2xl tracking-[0.6em] placeholder:tracking-[0.6em]"
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy || code.length !== OTP_LENGTH}>
        {busy ? <Loader2 className="animate-spin" /> : null}
        {busy ? t("auth.verifying") : submitLabel}
      </Button>
      <div className="text-center text-sm">
        {secondsLeft > 0 ? (
          <span className="text-muted-foreground">
            {t("auth.resendIn", { s: secondsLeft })}
          </span>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void send(phone)}
            className="font-medium underline-offset-4 hover:underline disabled:opacity-50"
          >
            {t("auth.resend")}
          </button>
        )}
      </div>
    </form>
  );
}
