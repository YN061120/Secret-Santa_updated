import { randomInt } from "node:crypto";
import { supabaseFetch } from "../../../lib/supabase";
import * as s from "../../../lib/security";
import { unmatched } from "../../../lib/matching";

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
const valid = (me: string, d: State) => d.ids.filter((r) =>
  r !== me && !d.done.some(([, x]) => x === r) &&
  !d.blocks.some(([a, b]) => (a === me && b === r) || (b === me && a === r)) &&
  unmatched(d.ids, d.blocks, [...d.done, [me, r]]).length === 0);
const settings = async () => (await db<{ draws_open: boolean; party_at: string | null }[]>("settings?select=draws_open,party_at"))[0];
const names = async () => new Map((await db<P[]>("participants?select=id,name")).map((p) => [p.id, p.name]));

export async function GET(req: Request) {
  try {
    const [me, set] = await Promise.all([current(req), settings()]);
    if (!me) return reply({ signedIn: false, partyAt: set.party_at });
    await db(`participants?id=eq.${me.id}`, "PATCH", { last_seen_at: new Date().toISOString() });
    const [state, byId] = await Promise.all([db<State>("rpc/draw_state", "POST", {}), names()]);
    const mine = state.done.find(([g]) => g === me.id);
    const [g] = mine ? await db<any[]>(`assignments?select=photo_token,submitted_at,drawn_at&giver_id=eq.${me.id}`) : [];
    return reply({
      gift: g ? { token: g.photo_token, submittedAt: g.submitted_at, drawnAt: g.drawn_at } : null,
      signedIn: true, partyAt: set.party_at, name: me.name, code: s.decrypt(me.code_enc), open: set.draws_open,
      recipient: mine ? byId.get(mine[1]) : null,
      wheel: !mine && set.draws_open ? valid(me.id, state).map((id) => byId.get(id)).sort() : [],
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
    if (b.action !== "draw") return reply({ error: "server" }, 400);
    for (let attempt = 0; attempt < 10; attempt++) {
      const state = await db<State>("rpc/draw_state", "POST", {});
      if (state.done.some(([g]) => g === me.id)) break;
      const options = valid(me.id, state);
      if (!options.length) return reply({ error: "stuck" }, 409);
      const pick = options[randomInt(options.length)];
      const result = await db<string>("rpc/commit_draw", "POST", { p_giver: me.id, p_recipient: pick, p_fp: state.fp });
      if (result === "CLOSED") return reply({ error: "closed" }, 409);
      if (result === "OK") {
        await db("history", "POST", { actor: me.name, action: `drew: ${me.name}` });
        await db("access_log", "POST", { actor: me.name, action: "draw", ip });
        break;
      }
    }
    const [mine] = await db<{ recipient_id: string }[]>(`assignments?select=recipient_id&giver_id=eq.${me.id}`);
    if (!mine) return reply({ error: "server" }, 409);
    return reply({ recipient: (await names()).get(mine.recipient_id) });
  } catch { return reply({ error: "server" }, 500); }
}
