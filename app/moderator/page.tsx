"use client";
import { useCallback, useEffect, useState } from "react";

import Gifts, { type GiftRow } from "./Gifts";

type Data = {
  gifts: GiftRow[];
  people: { id: string; name: string; stage: string }[];
  blocks: { a: string; b: string }[];
  settings: { draws_open: boolean; party_at: string | null };
  history: { id: number; at: string; action: string }[];
  stuck: string[];
};
const cairo = (d: string) => new Date(d).toLocaleString("en-GB", { timeZone: "Africa/Cairo" });

export default function Moderator() {
  const [data, setData] = useState<Data | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [when, setWhen] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/mod", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setData(json); else { setData(null); if (json.error !== "signin") setError(json.error); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(body: object) {
    setError("");
    const res = await fetch("/api/mod", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json();
    if (!res.ok) setError(json.error);
    if (json.message) setMessage(json.message);
    await load();
    return res.ok;
  }

  if (!data)
    return (
      <section>
        <h1>Moderator</h1>
        <input type="password" placeholder="Moderator code" value={text} onChange={(e) => setText(e.target.value)} />
        <button onClick={async () => { if (await act({ action: "login", code: text })) setText(""); }}>Sign in</button>
        <p className="bad">{error}</p>
      </section>
    );

  const linked = (x: string, y: string) => data.blocks.some((k) => (k.a === x && k.b === y) || (k.a === y && k.b === x));

  return (
    <section>
      <h1>Dashboard</h1>
      <p className="bad">{error}</p>
      <p className={data.stuck.length ? "bad" : "good"}>
        {data.people.length < 4 ? "Add at least 4 people." : data.stuck.length ? `Not everyone can be matched. Check blocks for: ${data.stuck.join(", ")}` : "✓ Everyone can be matched"}
      </p>
      <button onClick={() => act({ action: "open", open: !data.settings.draws_open })}>
        Draws are {data.settings.draws_open ? "OPEN (tap to close)" : "CLOSED (tap to open)"}
      </button>
      <p>Party: {data.settings.party_at ? cairo(data.settings.party_at) : "not set"} (Cairo)</p>
      <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      <button disabled={!when} onClick={async () => { if (await act({ action: "party", when })) setWhen(""); }}>Save party time</button>

      <h2>Participants ({data.people.length})</h2>
      <input placeholder="New name" maxLength={40} value={text} onChange={(e) => setText(e.target.value)} />
      <button onClick={async () => { if (await act({ action: "add", name: text })) setText(""); }}>Add</button>

      {message && (
        <div className="card">
          <textarea readOnly rows={5} value={message} />
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
          <button onClick={() => setMessage("")}>Close</button>
        </div>
      )}

      {data.people.map((p) => (
        <details key={p.id} className="card">
          <summary><b>{p.name}</b> · {p.stage}</summary>
          <button onClick={() => act({ action: "message", id: p.id })}>Code message</button>
          <button onClick={() => confirm("Replace the code? The old one stops working.") && act({ action: "newcode", id: p.id })}>New code</button>
          <button onClick={() => { const name = prompt("New name", p.name); if (name) void act({ action: "rename", id: p.id, name }); }}>Rename</button>
          <button onClick={() => confirm("Erase this person's draw and gift record?") && act({ action: "reset", id: p.id })}>Reset draw</button>
          <button onClick={() => confirm(`Remove ${p.name}? This also erases any draw they are part of, including the draw of the person giving to them.`) && act({ action: "remove", id: p.id })}>Remove</button>
          <p>Blocked (both ways):</p>
          {data.people.filter((o) => o.id !== p.id).map((o) => (
            <label key={o.id}>
              <input type="checkbox" checked={linked(p.id, o.id)}
                onChange={(e) => {
                  const others = data.people.filter((x) => x.id !== p.id && (x.id === o.id ? e.target.checked : linked(p.id, x.id))).map((x) => x.id);
                  void act({ action: "blocks", id: p.id, others });
                }} /> {o.name}
            </label>
          ))}
        </details>
      ))}

      <Gifts gifts={data.gifts} total={data.people.length} act={act} />

      <h2>History</h2>
      {data.history.map((h) => <p key={h.id} className="small">{cairo(h.at)} · {h.action}</p>)}
    </section>
  );
}
