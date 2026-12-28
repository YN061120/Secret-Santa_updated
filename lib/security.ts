import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

function env(name: string, min: number) {
  const v = process.env[name]?.trim();
  if (!v || v.length < min) throw new Error(`Set ${name} (at least ${min} characters) in Vercel and redeploy.`);
  return v;
}
export const hmac = (v: string) => createHmac("sha256", env("APP_SECRET", 32)).update(v).digest("hex");
const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const key = () => createHash("sha256").update("enc:" + env("APP_SECRET", 32)).digest();

const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 12 }, (_, i) => (i && i % 4 === 0 ? "-" : "") + ABC[randomInt(ABC.length)]).join("");
export const normalize = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function encrypt(text: string) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function decrypt(data: string) {
  const b = Buffer.from(data, "base64"), d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}

export const isModeratorCode = (c: string) => same(c, env("MODERATOR_CODE", 20));
const sign = (exp: number) => hmac(`mod:${exp}:${env("MODERATOR_CODE", 20)}`);
export function newSession() {
  const exp = Date.now() + 8 * 3600_000;
  return `${exp}.${sign(exp)}`;
}
export function validSession(token: string) {
  const [exp, mac] = token.split(".");
  return Number(exp) > Date.now() && !!mac && same(mac, sign(Number(exp)));
}

// Participant sign-in. Including code_hash means a new code signs the old session out.
const userMac = (id: string, exp: number, hash: string) => hmac(`user:${id}:${exp}:${hash}`);
export function userSession(id: string, hash: string) {
  const exp = Date.now() + 30 * 86400_000;
  return `${id}.${exp}.${userMac(id, exp, hash)}`;
}
export function validUser(token: string, hash: string) {
  const [id, exp, mac] = token.split(".");
  return Number(exp) > Date.now() && !!mac && same(mac, userMac(id, Number(exp), hash));
}
