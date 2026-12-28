"use client";
import { useCallback, useEffect, useState } from "react";

type Health = { ok: boolean; region: string; timings?: number[]; median?: number; code?: string; hint?: string };

export default function Page() {
  const [health, setHealth] = useState<Health | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [load, setLoad] = useState<number | null>(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    setFailed(false);
    const start = performance.now();
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      setHealth((await res.json()) as Health);
      setTotal(Math.round(performance.now() - start));
    } catch {
      setFailed(true);
    }
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (nav && nav.loadEventEnd > 0) setLoad(Math.round(nav.loadEventEnd));
    setBusy(false);
  }, []);

  useEffect(() => { void run(); }, [run]);

  return (
    <section>
      <h1>Secret Santa</h1>
      <p>Stage 1: connection and speed test</p>
      {busy && <p>Testing…</p>}
      {!busy && failed && <p className="bad">The server did not answer. Try again.</p>}
      {!busy && !failed && health && (
        <>
          <p className={health.ok ? "good" : "bad"}>{health.ok ? "✓ Database connected" : "✗ Not connected"}</p>
          <dl>
            <dt>Server region</dt><dd>{health.region}</dd>
            {health.ok ? (
              <>
                <dt>Database queries (ms)</dt><dd>{health.timings?.join(", ")}</dd>
                <dt>Median query</dt><dd>{health.median} ms</dd>
              </>
            ) : (
              <><dt>Error</dt><dd>{health.code}: {health.hint}</dd></>
            )}
            <dt>Phone → server → phone</dt><dd>{total} ms</dd>
            <dt>Page load</dt><dd>{load === null ? "press Test again" : `${load} ms`}</dd>
          </dl>
        </>
      )}
      <button onClick={run} disabled={busy}>Test again</button>
    </section>
  );
}
