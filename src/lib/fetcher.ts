/** SWR fetcher for our API routes, which all respond with `{ data }` or `{ error }`. */
export async function apiFetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.error) {
    throw new Error(json?.error || `Request failed (${res.status})`);
  }
  return json.data as T;
}
