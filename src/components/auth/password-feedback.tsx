"use client";

import { Check, X } from "lucide-react";

import { t as translate } from "@/lib/auth-messages";
import type { AuthMessageKey as MessageKey } from "@/lib/auth-messages";
import { passwordChecks, passwordErrorCode, passwordProblem, passwordStrength } from "@/lib/customer-identity";
import { cn } from "@/lib/utils";


export type NewPasswordErrors = { password?: string; confirm?: string };

/**
 * Field errors for a new password + its confirmation. `optional` allows an empty password
 * (sign-up by SMS code); `current` adds the "different from current" rule.
 */
export function validateNewPassword(
  input: { password: string; confirm: string; optional?: boolean; current?: string },
): NewPasswordErrors {
  const errors: NewPasswordErrors = {};
  if (!input.password) {
    if (input.optional && !input.confirm) return errors;
    errors.password = t("auth.err.password_required");
    return errors;
  }
  const problem = passwordProblem(input.password);
  if (problem) errors.password = t(`auth.err.${passwordErrorCode(problem)}` as MessageKey);
  else if (input.current && input.current === input.password) errors.password = t("auth.err.password_same");
  if (!input.confirm) errors.confirm = t("auth.err.confirm_required");
  else if (input.confirm !== input.password) errors.confirm = t("auth.err.password_mismatch");
  return errors;
}

const BAR = ["bg-destructive", "bg-amber-500", "bg-lime-500", "bg-green-600"];

const t = translate;

function Rule({ ok, touched, label }: { ok: boolean; touched: boolean; label: string }) {
  return (
    <li
      className={cn(
        "flex items-center gap-1.5 transition-colors",
        ok ? "text-green-700 dark:text-green-400" : touched ? "text-destructive" : "text-muted-foreground",
      )}
    >
      {ok ? <Check className="size-3.5 shrink-0" /> : <X className="size-3.5 shrink-0 opacity-70" />}
      <span>{label}</span>
      <span className="sr-only">{ok ? "✓" : "✗"}</span>
    </li>
  );
}

/** Live strength bar and rule checklist under a new-password field. */
export function PasswordFeedback({
  id,
  password,
  confirm,
  current,
  touched = false,
}: {
  id: string;
  password: string;
  /** Pass to show the "passwords match" rule. */
  confirm?: string;
  /** Pass to show the "different from current password" rule. */
  current?: string;
  /** After a submit attempt, unmet rules turn red instead of grey. */
  touched?: boolean;
}) {
  const checks = passwordChecks(password);
  const strength = passwordStrength(password);

  return (
    <div id={id} className="grid gap-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
          {[1, 2, 3, 4].map((step) => (
            <span
              key={step}
              className={cn("h-1 rounded-full transition-colors", strength >= step ? BAR[strength - 1] : "bg-foreground/10")}
            />
          ))}
        </div>
        {strength ? (
          <span className="shrink-0 text-xs text-muted-foreground">
            {t("auth.strength", { level: t(`auth.strength.${strength}` as MessageKey) })}
          </span>
        ) : null}
      </div>
      <ul aria-label={t("auth.rulesTitle")} className="grid gap-1 text-xs sm:grid-cols-2">
        <Rule ok={checks.length} touched={touched} label={t("auth.rule.length")} />
        <Rule ok={checks.letter} touched={touched} label={t("auth.rule.letter")} />
        <Rule ok={checks.number} touched={touched} label={t("auth.rule.number")} />
        <Rule ok={Boolean(password) && checks.ascii} touched={touched || !checks.ascii} label={t("auth.rule.ascii")} />
        {confirm !== undefined ? (
          <Rule ok={Boolean(password) && confirm === password} touched={touched || Boolean(confirm)} label={t("auth.rule.match")} />
        ) : null}
        {current ? (
          <Rule ok={Boolean(password) && password !== current} touched={touched} label={t("auth.rule.different")} />
        ) : null}
      </ul>
    </div>
  );
}
