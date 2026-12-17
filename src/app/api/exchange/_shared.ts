import { fail } from "@/app/api/auth/_shared";
import { getCurrentCustomer, type CustomerDoc } from "@/lib/customer-auth";

export { fail, guardOrigin, readJson } from "@/app/api/auth/_shared";

/** The signed-in, active member, or a 401 response to return. */
export async function requireMember(): Promise<{ customer: CustomerDoc; error?: never } | { customer?: never; error: Response }> {
  const customer = await getCurrentCustomer();
  if (!customer) return { error: fail("unauthorized", 401) };
  return { customer };
}

export function reference(prefix: string) {
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${rand}`;
}

/** Parses a positive decimal amount from user input. */
export function parseAmount(value: unknown) {
  const n = typeof value === "number" ? value : Number(String(value ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) && n > 0 && n < 1e12 ? n : null;
}
