import { rows, storage } from "../../../../lib/gift";

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const gone = new Response("Not found", { status: 404 });
  if (!/^[\w-]{43}$/.test(token)) return gone;
  const [g] = await rows(`gift_report?photo_token=eq.${token}`);
  if (!g) return gone;
  const file = await storage(`gifts/${g.photo_path}`);
  if (!file.ok) return gone;
  const name = encodeURIComponent(`${g.sender}-${g.recipient}.jpg`);
  return new Response(file.body, { headers: { "Content-Type": "image/jpeg", "Content-Disposition": `inline; filename*=UTF-8''${name}`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" } });
}
