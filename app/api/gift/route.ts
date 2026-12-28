import { randomBytes } from "node:crypto";
import { rows, storage, removePhoto, userId } from "../../../lib/gift";

const no = (status: number) => Response.json({ error: "server" }, { status });

// A JPEG body uploads the photo. A JSON body {bought:true} submits the gift.
export async function POST(req: Request) {
  try {
    const id = await userId(req);
    if (!id) return no(401);
    const mine = `assignments?giver_id=eq.${id}&submitted_at=is.null`;
    const [a] = await rows(mine);
    if (!a) return no(409);
    if (req.headers.get("content-type") === "image/jpeg") {
      const img = Buffer.from(await req.arrayBuffer());
      if (img.length > 2_000_000 || img.subarray(0, 3).toString("hex") !== "ffd8ff") return no(400);
      const token = randomBytes(32).toString("base64url");
      const path = `${id}/${randomBytes(8).toString("hex")}.jpg`; // ASCII only, so Arabic names are safe
      const up = await storage(`gifts/${path}`, { method: "POST", body: img, headers: { "Content-Type": "image/jpeg" } });
      if (!up.ok) return no(502);
      await rows(mine, "PATCH", { photo_path: path, photo_token: token });
      await removePhoto(a.photo_path);
    } else {
      if ((await req.json()).bought !== true || !a.photo_path) return no(400);
      await rows(mine, "PATCH", { submitted_at: new Date().toISOString() });
      await rows("history", "POST", { actor: "participant", action: "gift submitted" });
    }
    return Response.json({ ok: true });
  } catch { return no(500); }
}
