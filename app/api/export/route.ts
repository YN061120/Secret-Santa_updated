import ExcelJS from "exceljs";
import { decrypt } from "../../../lib/security";
import { rows, isMod } from "../../../lib/gift";

const COLS: Record<string, string> = { stage: "Stage", sender: "Sender", recipient: "Recipient", photo: "Photo link", drawn: "Draw date (Cairo)", submitted: "Submit date (Cairo)" };
const cairo = (d?: string) => (d ? new Date(d).toLocaleString("en-GB", { timeZone: "Africa/Cairo" }) : "");

export async function GET(req: Request) {
  if (!isMod(req)) return new Response("Sign in first", { status: 401 });
  const url = new URL(req.url);
  if (url.searchParams.get("type") === "codes") {
    const list = await rows("participants?select=name,code_enc&order=name");
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet("Codes");
    ws.columns = [{ header: "Name", key: "name", width: 28 }, { header: "Code", key: "code", width: 22 }];
    for (const p of list) ws.addRow({ name: p.name, code: decrypt(p.code_enc) });
    ws.getRow(1).font = { bold: true };
    return new Response(new Uint8Array(await wb.xlsx.writeBuffer()), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="codes.xlsx"', "Cache-Control": "no-store" } });
  }
  const keys = (url.searchParams.get("cols") ?? "").split(",").filter((k) => Object.hasOwn(COLS, k));
  if (!keys.length) return new Response("Choose a column", { status: 400 });
  const [people, gifts] = await Promise.all([rows("participants?select=id,name,first_login_at&order=name"), rows("gift_report")]);
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Secret Santa", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = keys.map((key) => ({ header: COLS[key], key, width: key === "photo" ? 60 : 24 }));
  for (const p of people) {
    const g = gifts.find((x) => x.giver_id === p.id);
    const link = g?.photo_token ? `${url.origin}/api/photo/${g.photo_token}` : "";
    sheet.addRow({ stage: g?.submitted_at ? "Submitted" : g ? "Drew, not submitted" : p.first_login_at ? "Logged in" : "Never logged in",
      sender: p.name, recipient: g?.recipient ?? "", photo: link ? { text: link, hyperlink: link } : "", drawn: cairo(g?.drawn_at), submitted: cairo(g?.submitted_at) });
  }
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14532D" } };
  return new Response(new Uint8Array(await book.xlsx.writeBuffer()), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="secret-santa.xlsx"', "Cache-Control": "no-store" } });
}
