import { supabaseFetch } from "./supabase";
import * as s from "./security";

export async function rows<T = any>(path: string, method = "GET", body?: unknown): Promise<T[]> {
  const res = await supabaseFetch(path, { method, body: body ? JSON.stringify(body) : undefined, headers: { "Content-Type": "application/json", Prefer: "return=representation" } });
  if (!res.ok) throw new Error(`Database error ${res.status}. Did you run 04_gift.sql?`);
  const text = await res.text();
  return text ? JSON.parse(text) : [];
}
export function storage(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL!.trim().replace(/\/(rest\/v1)?\/?$/, "");
  const key = process.env.SUPABASE_SECRET_KEY!.trim();
  return fetch(`${url}/storage/v1/object/${path}`, { ...init, cache: "no-store", headers: { ...init.headers, apikey: key, Authorization: `Bearer ${key}` } });
}
export const removePhoto = async (path?: string | null) => { if (path) await storage(`gifts/${path}`, { method: "DELETE" }); };
export const isMod = (req: Request) => s.validSession(/(?:^|; )mod=([^;]+)/.exec(req.headers.get("cookie") ?? "")?.[1] ?? "");
export async function userId(req: Request) {
  const token = /(?:^|; )p=([^;]+)/.exec(req.headers.get("cookie") ?? "")?.[1] ?? "";
  const id = token.split(".")[0];
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [p] = await rows(`participants?select=code_hash&id=eq.${id}`);
  return p && s.validUser(token, p.code_hash) ? id : null;
}
