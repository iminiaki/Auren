import { AuthError } from "@/components/auth-context";
import { AUTH_MESSAGES, t, type AuthMessageKey } from "@/lib/auth-messages";

/** Turns an API error code into a sentence. */
export function authErrorMessage(error: unknown) {
  const code = error instanceof AuthError ? error.code : typeof error === "string" ? error : "server_error";
  const key = `auth.err.${code}`;
  const known = key in AUTH_MESSAGES ? (key as AuthMessageKey) : "auth.err.server_error";
  const details = error instanceof AuthError ? error.details : {};
  const retryIn = error instanceof AuthError ? error.retryIn : undefined;
  const vars: Record<string, string | number> = { s: retryIn ?? 60 };
  for (const [k, v] of Object.entries(details)) if (typeof v === "number" || typeof v === "string") vars[k] = v;
  if (typeof vars.limitUsd === "number") vars.limitUsd = vars.limitUsd.toLocaleString("en-US");
  return t(known, vars);
}
