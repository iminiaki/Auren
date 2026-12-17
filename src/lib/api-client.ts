/** Small JSON client for the auth and exchange APIs. Errors carry the API's stable `code`. */

export class AuthError extends Error {
  code: string;
  retryIn?: number;
  details: Record<string, unknown>;
  constructor(code: string, details: Record<string, unknown> = {}) {
    super(code);
    this.code = code;
    this.retryIn = typeof details.retryIn === "number" ? details.retryIn : undefined;
    this.details = details;
  }
}

export async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const response = await fetch(path, {
    method: init?.method || (init?.body ? "POST" : "GET"),
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    credentials: "same-origin",
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as T & { code?: string; error?: string };
  if (!response.ok) throw new AuthError(data.code || data.error || "server_error", data as Record<string, unknown>);
  return data;
}

/** SWR fetcher for `{ data }` responses. */
export async function dataFetcher<T>(path: string): Promise<T> {
  return (await call<{ data: T }>(path)).data;
}
