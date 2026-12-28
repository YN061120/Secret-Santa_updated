// Server only. Never import this from a "use client" file.
export function supabaseFetch(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/(rest\/v1)?\/?$/, "");
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key) throw new Error("MISSING_ENV");

  const headers = new Headers(init.headers);
  headers.set("apikey", key); // new sb_secret_ keys go here, not in Authorization
  return fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
}
