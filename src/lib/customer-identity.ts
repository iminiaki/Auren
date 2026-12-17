/** Shared (client + server) helpers for member identifiers and passwords. */

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Persian/Arabic digits → ASCII, so codes typed on a Persian keyboard still work. */
export function toAsciiDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (ch) => {
    const p = PERSIAN_DIGITS.indexOf(ch);
    return String(p >= 0 ? p : ARABIC_DIGITS.indexOf(ch));
  });
}

/** Iranian mobile numbers: 09xxxxxxxxx, also accepting +98 / 0098 prefixes. */
export function normalizeIranMobile(value: string) {
  const digits = toAsciiDigits(value).replace(/[\s()-]/g, "");
  const local = digits.replace(/^(\+98|0098|98)(?=9\d{9}$)/, "0");
  return /^09\d{9}$/.test(local) ? local : null;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeCustomerEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return EMAIL_PATTERN.test(normalizeCustomerEmail(email));
}

/** One-time codes are sent by SMS, so only Iranian mobiles (09xxxxxxxxx) qualify. */
export function normalizeOtpPhone(value: string) {
  return normalizeIranMobile(value);
}

/** A sign-in identifier is either an email or an Iranian mobile number. */
export function parseIdentifier(
  value: string,
): { kind: "email"; value: string } | { kind: "phone"; value: string } | null {
  const trimmed = value.trim();
  if (trimmed.includes("@")) {
    return isValidEmail(trimmed) ? { kind: "email", value: normalizeCustomerEmail(trimmed) } : null;
  }
  const phone = normalizeIranMobile(trimmed);
  return phone ? { kind: "phone", value: phone } : null;
}

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/**
 * Passwords use English letters, digits, symbols and spaces only (printable ASCII). Persian/Arabic
 * letters and digits are rejected: they depend on the keyboard layout, so the same password could
 * not be typed on another device.
 */
const ASCII_ONLY = /^[\x20-\x7E]*$/;
const HAS_LETTER = /[A-Za-z]/;
const HAS_DIGIT = /[0-9]/;

/** Each password rule on its own, for the live checklist in the UI. */
export function passwordChecks(password: string) {
  return {
    length: password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH,
    letter: HAS_LETTER.test(password),
    number: HAS_DIGIT.test(password),
    ascii: ASCII_ONLY.test(password),
  };
}

export type PasswordProblem = "charset" | "short" | "long" | "weak";

/** The first broken rule, or null. Shared by the browser and the API so both enforce the same thing. */
export function passwordProblem(password: string): PasswordProblem | null {
  if (!ASCII_ONLY.test(password)) return "charset";
  if (password.length < PASSWORD_MIN_LENGTH) return "short";
  if (password.length > PASSWORD_MAX_LENGTH) return "long";
  if (!HAS_LETTER.test(password) || !HAS_DIGIT.test(password)) return "weak";
  return null;
}

/** API / message code for a password problem. */
export function passwordErrorCode(problem: PasswordProblem) {
  if (problem === "charset") return "password_charset";
  return problem === "short" ? "password_short" : problem === "long" ? "password_long" : "password_weak";
}

/** 0–4 for the strength bar: rules met, plus a point for length 12+ or mixed character types. */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  const checks = passwordChecks(password);
  let score = Number(checks.length) + Number(checks.letter && checks.number);
  if (password.length >= 12) score += 1;
  if (/[^\p{L}\p{N}]/u.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password))) score += 1;
  if (!checks.length || !checks.ascii) score = Math.min(score, 1);
  return Math.max(1, Math.min(4, score)) as 1 | 2 | 3 | 4;
}

export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 60;
