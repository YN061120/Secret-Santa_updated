import { supabaseFetch } from "../../../lib/supabase";
import * as s from "../../../lib/security";

export const dynamic = "force-dynamic";
type P = { code_enc: string; id: string; name: string; code_hash: string; first_login_at: string | null };
type State = { ids: string[]; blocks: [string, string][]; done: [string, string][]; fp: string };

async function db<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await supabaseFetch(path, { method, body: body ? JSON.stringify(body) : undefined, headers: { "Content-Type": "application/json" } });
  const text = await res.text();
  if (!res.ok) { console.error(path.split("?")[0], res.status, text); throw new Error("server"); }
  return (text ? JSON.parse(text) : null) as T;
}
const reply = (data: unknown, status = 200, cookie?: string) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...(cookie !== undefined ? { "Set-Cookie": `p=${cookie}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${cookie ? 2592000 : 0}` } : {}) } });
const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
const select = "participants?select=id,name,code_hash,code_enc,first_login_at";

async function current(req: Request) {
  const token = /(?:^|; )p=([^;]+)/.exec(req.headers.get("cookie") ?? "")?.[1] ?? "";
  const id = token.split(".")[0];
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [p] = await db<P[]>(`${select}&id=eq.${id}`);
  return p && s.validUser(token, p.code_hash) ? p : null;
}
const settings = async () => (await db<{ budget: number; draws_open: boolean; party_at: string | null }[]>("settings?select=draws_open,party_at,budget"))[0];
const names = async () => new Map((await db<P[]>("participants?select=id,name")).map((p) => [p.id, p.name]));

export async function GET(req: Request) {
  try {
    const [me, set] = await Promise.all([current(req), settings()]);
    if (!me) return reply({ signedIn: false, partyAt: set.party_at });
    await db(`participants?id=eq.${me.id}`, "PATCH", { last_seen_at: new Date().toISOString() });
    const [g] = await db<any[]>(`assignments?select=recipient_id,photo_token,submitted_at,drawn_at,seen_at&giver_id=eq.${me.id}`);
    const byId = await names();
    return reply({
      gift: g ? { token: g.photo_token, submittedAt: g.submitted_at, drawnAt: g.drawn_at } : null,
      signedIn: true, partyAt: set.party_at, budget: set.budget, name: me.name, code: s.decrypt(me.code_enc),
      recipient: g ? byId.get(g.recipient_id) : null, seen: !!g?.seen_at, count: byId.size - 1,
    });
  } catch { return reply({ error: "server" }, 500); }
}

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as { action?: string; code?: string };
    if (b.action === "logout") return reply({ ok: true }, 200, "");
    const ip = ipOf(req);
    if (b.action === "login") {
      const rateKey = s.hmac("user:" + ip);
      if (!(await db<boolean>("rpc/check_user_rate", "POST", { p_key: rateKey }))) return reply({ error: "wait" }, 429);
      const hash = s.hmac(s.normalize(String(b.code ?? "").slice(0, 40)));
      const [p] = await db<P[]>(`${select}&code_hash=eq.${hash}`);
      await db("access_log", "POST", { actor: p?.name ?? "unknown", action: p ? "login" : "failed login", ip });
      if (!p) return reply({ error: "wrong" }, 401);
      await db(`rate_hits?key=eq.${rateKey}`, "DELETE");
      if (!p.first_login_at) await db(`participants?id=eq.${p.id}`, "PATCH", { first_login_at: new Date().toISOString() });
      return reply({ ok: true }, 200, s.userSession(p.id, p.code_hash));
    }
    const me = await current(req);
    if (!me) return reply({ error: "signin" }, 401);
    if (b.action !== "seen") return reply({ error: "server" }, 400);
    await db(`assignments?giver_id=eq.${me.id}&seen_at=is.null`, "PATCH", { seen_at: new Date().toISOString() });
    return reply({ ok: true });
  } catch { return reply({ error: "server" }, 500); }
}
