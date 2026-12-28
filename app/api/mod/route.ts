import { supabaseFetch } from "../../../lib/supabase";
import * as s from "../../../lib/security";
import { rows, removePhoto } from "../../../lib/gift";
import { randomBytes } from "node:crypto";
import { unmatched } from "../../../lib/matching";

export const dynamic = "force-dynamic";
type P = { id: string; name: string; first_login_at: string | null; last_seen_at: string | null; code_enc: string };
type A = { giver_id: string; recipient_id: string; submitted_at: string | null };

async function db<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await supabaseFetch(path, { method, body: body ? JSON.stringify(body) : undefined, headers: { "Content-Type": "application/json" } });
  const text = await res.text();
  if (!res.ok) {
    if (text.includes("ASSIGNED")) throw new Error("A draw already uses one of these pairs.");
    if (text.includes("23505")) throw new Error("That name already exists.");
    if (text.includes("23514")) throw new Error("Type a name of 1 to 40 characters.");
    throw new Error(`Database error ${res.status}. Did you run 02_app.sql?`);
  }
  return (text ? JSON.parse(text) : null) as T;
}
const signedIn = (req: Request) => s.validSession(/(?:^|; )mod=([^;]+)/.exec(req.headers.get("cookie") ?? "")?.[1] ?? "");
const reply = (data: unknown, status = 200, cookie?: string) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...(cookie ? { "Set-Cookie": `mod=${cookie}; Path=/; HttpOnly; Secure; SameSite=Strict` } : {}) } });
const fail = (e: unknown) => reply({ error: e instanceof Error ? e.message : "Something went wrong" }, 400);

export async function GET(req: Request) {
  try {
    if (!signedIn(req)) return reply({ error: "signin" }, 401);
    const [people, blocks, done, settings, history] = await Promise.all([
      db<P[]>("participants?select=id,name,first_login_at,last_seen_at,code_enc&order=name"),
      db<{ a: string; b: string }[]>("blocks?select=a,b"),
      db<A[]>("assignments?select=giver_id,recipient_id,submitted_at"),
      db<{ draws_open: boolean; party_at: string | null }[]>("settings?select=draws_open,party_at"),
      db("history?select=id,at,action&order=id.desc&limit=50"),
    ]);
    const stuck = unmatched(people.map((p) => p.id), blocks.map((b) => [b.a, b.b]), done.map((d) => [d.giver_id, d.recipient_id]));
    const gifts = await rows("gift_report?select=giver_id,sender,recipient,submitted_at,photo_token&order=sender");
    return reply({
      gifts,
      people: people.map((p) => {
        const a = done.find((d) => d.giver_id === p.id);
        return { id: p.id, name: p.name, code: s.decrypt(p.code_enc), active: Date.now() - Date.parse(p.last_seen_at ?? "") < 180_000, stage: a?.submitted_at ? "Submitted" : a ? "Drew, not submitted" : p.first_login_at ? "Logged in" : "Never logged in" };
      }),
      blocks, settings: settings[0], history,
      stuck: people.filter((p) => stuck.includes(p.id)).map((p) => p.name),
    });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as Record<string, any>;
    if (b.action === "login") {
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
      const rateKey = s.hmac("mod:" + ip);
      if (!(await db<boolean>("rpc/check_rate", "POST", { p_key: rateKey }))) return reply({ error: "Too many attempts. Wait 15 minutes." }, 429);
      const ok = s.isModeratorCode(String(b.code ?? "").trim());
      await db("access_log", "POST", { actor: "moderator", action: ok ? "login" : "failed login", ip });
      if (ok) await db(`rate_hits?key=eq.${rateKey}`, "DELETE"); // only failed tries should count
      return ok ? reply({ ok }, 200, s.newSession()) : reply({ error: "Wrong code" }, 401);
    }
    if (b.action === "logout") return new Response("{}", { headers: { "Content-Type": "application/json", "Set-Cookie": "mod=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0" } });
    if (!signedIn(req)) return reply({ error: "signin" }, 401);
    const id = String(b.id ?? "");
    if (b.id && !/^[0-9a-f-]{36}$/.test(id)) throw new Error("Bad id");
    const name = String(b.name ?? "").trim();
    const codeFields = () => { const c = s.newCode(); return { code_hash: s.hmac(s.normalize(c)), code_enc: s.encrypt(c) }; };
    const who = async () => (await db<P[]>(`participants?select=name,code_enc&id=eq.${id}`))[0];
    const label = id ? (await who())?.name : name;
    let message: string | undefined;

    const photos = id && ["reset", "remove", "resetphoto"].includes(b.action)
      ? await rows(`assignments?select=photo_path&or=(giver_id.eq.${id}${b.action === "remove" ? `,recipient_id.eq.${id}` : ""})`) : [];

    if (b.action === "resetphoto") await rows(`assignments?giver_id=eq.${id}`, "PATCH", { photo_path: null, photo_token: null, submitted_at: null });
    else if (b.action === "assign") {
      const to = String(b.to ?? "");
      if (!/^[0-9a-f-]{36}$/.test(to)) throw new Error("Bad id");
      const [all, bl, done] = await Promise.all([rows("participants?select=id"), rows("blocks?select=a,b"), rows("assignments?select=giver_id,recipient_id,photo_path")]);
      const next = [...done.filter((d) => d.giver_id !== id).map((d) => [d.giver_id, d.recipient_id] as [string, string]), [id, to] as [string, string]];
      const taken = done.some((d) => d.recipient_id === to && d.giver_id !== id);
      if (!taken && unmatched(all.map((p) => p.id), bl.map((x) => [x.a, x.b]), next).length) throw new Error("That choice would leave someone without a match.");
      const result = await db<string>("rpc/set_assignment", "POST", { p_giver: id, p_recipient: to });
      if (result === "TAKEN") throw new Error("Someone already gives to that person. Reset their draw first.");
      if (result === "BLOCKED" || result === "SELF") throw new Error("That pair is not allowed.");
      if (result === "OK") await removePhoto(done.find((d) => d.giver_id === id)?.photo_path);
    }
    else if (b.action === "newlink") await rows(`assignments?giver_id=eq.${id}&photo_path=not.is.null`, "PATCH", { photo_token: randomBytes(32).toString("base64url") });
    else if (b.action === "add") await db("participants", "POST", { name, ...codeFields() });
    else if (b.action === "rename") await db(`participants?id=eq.${id}`, "PATCH", { name });
    else if (b.action === "remove") await db(`participants?id=eq.${id}`, "DELETE");
    else if (b.action === "newcode") await db(`participants?id=eq.${id}`, "PATCH", codeFields());
    else if (b.action === "blocks") await db("rpc/set_blocks", "POST", { p_id: id, p_others: b.others });
    else if (b.action === "reset") await db(`assignments?giver_id=eq.${id}`, "DELETE");
    else if (b.action === "open") await db("settings?id=eq.1", "PATCH", { draws_open: !!b.open });
    else if (b.action === "party") await db("rpc/set_party", "POST", { p_local: String(b.when ?? "") });
    else if (b.action === "message") {
      const p = await who();
      message = `ماري كريسماس يا ${p.name} 🎄\nالكود بتاعك: ${s.decrypt(p.code_enc)}\nادخل من هنا: ${new URL(req.url).origin}\nخلي الكود سر بينك وبين نفسك.\nالميزانيه لحد 100 جنيه`;
    } else throw new Error("Unknown action");

    for (const p of photos) await removePhoto(p.photo_path);
    await db("history", "POST", { actor: "moderator", action: `${b.action}${label ? ": " + label : ""}` });
    return reply({ ok: true, message });
  } catch (e) { return fail(e); }
}
