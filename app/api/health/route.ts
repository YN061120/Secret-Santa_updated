import { supabaseFetch } from "../../../lib/supabase";

export const dynamic = "force-dynamic";

const HINTS: Record<string, string> = {
  MISSING_ENV: "Add SUPABASE_URL and SUPABASE_SECRET_KEY in Vercel, then redeploy.",
  "401": "Supabase rejected the key. Check SUPABASE_SECRET_KEY and redeploy.",
  "403": "Permission denied. Run supabase/01_health.sql again.",
  "404": "Table not found. Run supabase/01_health.sql and check SUPABASE_URL.",
};

export async function GET() {
  const region = process.env.VERCEL_REGION ?? "unknown";
  const timings: number[] = [];
  try {
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      const res = await supabaseFetch("app_health?select=note&id=eq.1");
      if (!res.ok) throw new Error(String(res.status));
      const rows = (await res.json()) as unknown[];
      if (rows.length !== 1) throw new Error("NO_ROW");
      timings.push(Math.round(performance.now() - start));
    }
  } catch (error) {
    const code = error instanceof Error ? error.message : "UNKNOWN";
    const hint = HINTS[code] ?? "Could not reach the database. Check SUPABASE_URL and that the SQL ran.";
    return Response.json({ ok: false, region, code, hint }, { status: 500 });
  }
  const median = [...timings].sort((a, b) => a - b)[2];
  return Response.json({ ok: true, region, timings, median }, { headers: { "Cache-Control": "no-store" } });
}
