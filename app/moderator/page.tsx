"use client";
import { useCallback, useEffect, useState } from "react";

import { tr } from "../../lib/ar";
import Gifts, { type GiftRow } from "./Gifts";

type Data = {
  gifts: GiftRow[];
  people: { id: string; name: string; stage: string; active: boolean }[];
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
  const [lang, setLang] = useState("en");
  const [now, setNow] = useState(0);
  const t = tr(lang);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; }, [lang]);
  const switcher = <button onClick={() => setLang(lang === "en" ? "ar" : "en")}>{lang === "en" ? "العربية" : "English"}</button>;

  const load = useCallback(async () => {
    const res = await fetch("/api/mod", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) setData(json); else { setData(null); if (json.error !== "signin") setError(json.error); }
  }, []);
  useEffect(() => { void load(); setNow(Date.now()); const i = setInterval(() => { setNow(Date.now()); void load(); }, 30000); return () => clearInterval(i); }, [load]);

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
        {switcher}
        <h1>{t("Moderator")}</h1>
        <input type="password" placeholder={t("Moderator code")} value={text} onChange={(e) => setText(e.target.value)} />
        <button onClick={async () => { if (await act({ action: "login", code: text })) setText(""); }}>{t("Sign in")}</button>
        <p className="bad">{error}</p>
      </section>
    );

  const linked = (x: string, y: string) => data.blocks.some((k) => (k.a === x && k.b === y) || (k.a === y && k.b === x));

  return (
    <section>
      {switcher}
      <h1>{t("Dashboard")}</h1>
      {data.settings.party_at && now > 0 && Date.parse(data.settings.party_at) > now && (() => {
        const n = Math.floor((Date.parse(data.settings.party_at!) - now) / 60000);
        return <p className="count">{t("Party in")} {Math.floor(n / 1440)}{lang === "ar" ? " يوم " : "d "}{Math.floor(n / 60) % 24}{lang === "ar" ? " ساعة " : "h "}{n % 60}{lang === "ar" ? " دقيقة" : "m"}</p>;
      })()}
      <p className="bad">{error}</p>
      <p className={data.stuck.length ? "bad" : "good"}>
        {data.people.length < 4 ? t("Add at least 4 people.") : data.stuck.length ? `${t("Not everyone can be matched. Check blocks for:")} ${data.stuck.join(", ")}` : t("✓ Everyone can be matched")}
      </p>
      <button onClick={() => act({ action: "open", open: !data.settings.draws_open })}>
        {t(data.settings.draws_open ? "Draws are OPEN (tap to close)" : "Draws are CLOSED (tap to open)")}
      </button>
      <p>{t("Party")}: {data.settings.party_at ? cairo(data.settings.party_at) : t("not set")} ({t("Cairo")})</p>
      <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      <button disabled={!when} onClick={async () => { if (await act({ action: "party", when })) setWhen(""); }}>{t("Save party time")}</button>

      <h2>{t("Participants")} ({data.people.length})</h2>
      <input placeholder={t("New name")} maxLength={40} value={text} onChange={(e) => setText(e.target.value)} />
      <button onClick={async () => { if (await act({ action: "add", name: text })) setText(""); }}>{t("Add")}</button>

      {message && (
        <div className="card">
          <textarea readOnly rows={5} value={message} />
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">{t("Send on WhatsApp")}</a>
          <button onClick={() => setMessage("")}>{t("Close")}</button>
        </div>
      )}

      {data.people.map((p) => (
        <details key={p.id} className="card">
          <summary><b>{p.name}</b> · {t(p.stage)}{p.active && <span className="good"> ● {t("Active now")}</span>}</summary>
          <button onClick={() => act({ action: "message", id: p.id })}>{t("Code message")}</button>
          <button onClick={() => confirm(t("Replace the code? The old one stops working.")) && act({ action: "newcode", id: p.id })}>{t("New code")}</button>
          <button onClick={() => { const name = prompt(t("New name"), p.name); if (name) void act({ action: "rename", id: p.id, name }); }}>{t("Rename")}</button>
          <button onClick={() => confirm(t("Erase this person's draw and gift record?")) && act({ action: "reset", id: p.id })}>{t("Reset draw")}</button>
          <button onClick={() => confirm(`${p.name}: ${t("Remove this person and every draw they are part of?")}`) && act({ action: "remove", id: p.id })}>{t("Remove")}</button>
          <label>{t("Gives to (set by hand)")}
            <select value="" onChange={(e) => e.target.value && confirm(t("Set this recipient? Any gift photo of this person is erased.")) && act({ action: "assign", id: p.id, to: e.target.value })}>
              <option value="">{t("Choose a name")}</option>
              {data.people.filter((o) => o.id !== p.id && !linked(p.id, o.id)).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
          <p>{t("Blocked (both ways):")}</p>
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

      <Gifts gifts={data.gifts} total={data.people.length} act={act} t={t} />

      <h2>{t("History")}</h2>
      {data.history.map((h) => <p key={h.id} className="small">{cairo(h.at)} · {h.action}</p>)}
    </section>
  );
}
