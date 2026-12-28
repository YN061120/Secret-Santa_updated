"use client";
import { useCallback, useEffect, useState } from "react";

import { tr } from "../../lib/ar";
import { useLang } from "../../lib/lang";
import Countdown from "../Countdown";
import { Tools, Copy, Church, Icon } from "../ui";

const PAGES = ["Overview", "Participants", "Matching and blocks", "Gifts and export", "Sender Details", "History"];
import Gifts, { type GiftRow } from "./Gifts";

type Data = {
  gifts: GiftRow[];
  people: { code: string; id: string; name: string; stage: string; active: boolean }[];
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
  const [lang] = useLang();
  const [page, setPage] = useState("Overview");
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState("");
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const t = tr(lang);

  const load = useCallback(async () => {
    const res = await fetch("/api/mod", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setData(json); else { setData(null); if (json.error !== "signin") setError(json.error); }
  }, []);
  useEffect(() => { void load(); const i = setInterval(() => void load(), 30000); return () => clearInterval(i); }, [load]);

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
        <Church /><Tools />
        <h1>{t("Moderator")}</h1>
        <input type="password" placeholder={t("Moderator code")} value={text} onChange={(e) => setText(e.target.value)} />
        <button onClick={async () => { if (await act({ action: "login", code: text })) setText(""); }}>{t("Sign in")}</button>
        <a className="modlink" href="/">{t("Back")}</a>
        <p className="bad">{t(error)}</p>
      </section>
    );

  const linked = (x: string, y: string) => data.blocks.some((k) => (k.a === x && k.b === y) || (k.a === y && k.b === x));

  const clean = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const receiver = data.people.find((x) => x.id === found);
  const sender = receiver && data.gifts.find((g) => g.recipient === receiver.name);

  return (
    <div className="shell">
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <nav className={menu ? "side open" : "side"} id="side">
        <span className="logo" />
        {PAGES.map((x) => <button key={x} aria-current={page === x ? "page" : undefined} onClick={() => { setPage(x); setMenu(false); }}>{t(x)}</button>)}
      </nav>
      <div className="content">
        <div className="row"><button className="ib burger" aria-label={t("Menu")} aria-expanded={menu} aria-controls="side" onClick={() => setMenu(!menu)}><Icon d="M4 6h16M4 12h16M4 18h16" /></button><h1>{t(page)}</h1><Tools /></div>
        {error && <p className="bad" role="alert">{t(error)}</p>}

        {page === "Overview" && <div className="card">
          <Countdown at={data.settings.party_at} lang={lang} label={t("Party in")} />
          <p>{t("Participants")}: {data.people.length}</p>
          <p className={data.stuck.length ? "bad" : "good"}>{data.people.length < 4 ? t("Add at least 4 people.") : data.stuck.length ? `${t("Not everyone can be matched. Check blocks for:")} ${data.stuck.join(", ")}` : t("✓ Everyone can be matched")}</p>
          <button onClick={() => act({ action: "open", open: !data.settings.draws_open })}>{t(data.settings.draws_open ? "Draws are OPEN (tap to close)" : "Draws are CLOSED (tap to open)")}</button>
          <p>{t("Party")}: {data.settings.party_at ? cairo(data.settings.party_at) : t("not set")} ({t("Cairo")})</p>
          <input type="datetime-local" aria-label={t("Party")} value={when} onChange={(e) => setWhen(e.target.value)} />
          <button disabled={!when} onClick={async () => { if (await act({ action: "party", when })) setWhen(""); }}>{t("Save party time")}</button>
        </div>}

        {page === "Participants" && <>
          <button onClick={() => { location.href = "/api/export?type=codes"; }}>{t("Download codes")}</button>
          <div className="card"><h2>{t("Add a participant")}</h2><div className="row">
            <input aria-label={t("New name")} placeholder={t("New name")} maxLength={40} value={text} onChange={(e) => setText(e.target.value)} />
            <input aria-label={t("Code")} placeholder={t("Code is created for you")} readOnly />
            <button onClick={async () => { if (await act({ action: "add", name: text })) setText(""); }}>{t("Add")}</button></div></div>
          {message && <div className="card"><textarea readOnly rows={5} value={message} /><a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">{t("Send on WhatsApp")}</a><button className="ghost" onClick={() => setMessage("")}>{t("Close")}</button></div>}
          {data.people.map((p) => <div key={p.id} className="card">
            <div className="row"><b>{p.name}</b><span className="code" dir="ltr">{p.code}</span><Copy code={p.code} name={p.name} /></div>
            <p className="small">{t(p.stage)}{p.active && ` ● ${t("Active now")}`}</p>
            <div className="row">
              <button className="ghost" onClick={() => confirm(t("Replace the code? The old one stops working.")) && act({ action: "newcode", id: p.id })}>{t("New code")}</button>
              <button className="ghost" onClick={() => act({ action: "message", id: p.id })}>{t("Code message")}</button>
              <button className="ghost" onClick={() => { const name = prompt(t("New name"), p.name); if (name) void act({ action: "rename", id: p.id, name }); }}>{t("Rename")}</button>
              <button className="ghost" onClick={() => confirm(`${p.name}: ${t("Remove this person and every draw they are part of?")}`) && act({ action: "remove", id: p.id })}>{t("Remove")}</button>
            </div></div>)}
        </>}

        {page === "Matching and blocks" && data.people.map((p) => <details key={p.id} className="card">
          <summary><b>{p.name}</b></summary>
          <button className="ghost" onClick={() => confirm(t("Erase this person's draw and gift record?")) && act({ action: "reset", id: p.id })}>{t("Reset draw")}</button>
          <label>{t("Gives to (set by hand)")}
            <select value="" onChange={(e) => e.target.value && confirm(t("Set this recipient? Any gift photo of this person is erased.")) && act({ action: "assign", id: p.id, to: e.target.value })}>
              <option value="">{t("Choose a name")}</option>
              {data.people.filter((o) => o.id !== p.id && !linked(p.id, o.id)).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select></label>
          <p>{t("Blocked (both ways):")}</p>
          {data.people.filter((o) => o.id !== p.id).map((o) => <label key={o.id}><input type="checkbox" checked={linked(p.id, o.id)} onChange={(e) => void act({ action: "blocks", id: p.id, others: data.people.filter((x) => x.id !== p.id && (x.id === o.id ? e.target.checked : linked(p.id, x.id))).map((x) => x.id) })} /> {o.name}</label>)}
        </details>)}

        {page === "Gifts and export" && <Gifts gifts={data.gifts} total={data.people.length} act={act} t={t} />}

        {page === "Sender Details" && <>
          <form className="card" onSubmit={(e) => { e.preventDefault(); const r = data.people.find((x) => clean(x.code) === clean(query)); setFound(r?.id ?? "none"); }}>
            <label htmlFor="q">{t("Receiver's code")}</label>
            <div className="row"><input id="q" dir="ltr" autoComplete="off" placeholder="XXXX-XXXX-XXXX" value={query} onChange={(e) => setQuery(e.target.value)} /><button>{t("Search")}</button></div>
          </form>
          {found === "none" && <p className="bad" role="alert">{t("No one has this code.")}</p>}
          {receiver && <div className="card"><p>{t("Recipient")}: <b>{receiver.name}</b></p><p>{t("Sender")}: <b>{sender ? sender.sender : t("not set")}</b></p>
            {sender ? <button className="ghost" onClick={() => confirm(t("Erase this person's draw and gift record?")) && act({ action: "reset", id: sender.giver_id })}>{t("Remove this sender")}</button>
              : <label>{t("Assign a sender")}<select value="" onChange={(e) => e.target.value && confirm(t("Set this sender? Their earlier draw and gift photo are replaced.")) && act({ action: "assign", id: e.target.value, to: receiver.id })}>
                <option value="">{t("Choose a name")}</option>
                {data.people.filter((o) => o.id !== receiver.id && !linked(receiver.id, o.id)).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select></label>}
          </div>}
        </>}

        {page === "History" && <div className="card">{data.history.map((h) => <p key={h.id} className="small">{cairo(h.at)} · {h.action}</p>)}</div>}
      </div>
    </div>
  );
}
