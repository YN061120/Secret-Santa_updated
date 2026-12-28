"use client";
import { useState } from "react";
import { useLang } from "../lib/lang";
import * as sound from "../lib/sound";

export const Icon = ({ d }: { d: string }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg>;

export function Tools() {
  const [lang, setLang] = useLang();
  const [playing, setPlaying] = useState(false);
  const [mute, setMute] = useState(false);
  const ar = lang === "ar";
  const theme = () => {
    const d = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = d;
    try { localStorage.setItem("theme", d); } catch {}
  };
  return (
    <div className="tools">
      <button className="ib" onClick={() => setLang(ar ? "en" : "ar")}>{ar ? "English" : "العربية"}</button>
      <button className="ib" aria-pressed={playing} aria-label={ar ? "المزيكا" : "Music"} onClick={() => { if (playing) { sound.stopMusic(); setPlaying(false); } else setPlaying(sound.startMusic()); }}>
        <Icon d={playing ? "M8 5v14M16 5v14" : "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0"} /></button>
      <button className="ib" aria-pressed={mute} aria-label={ar ? "كتم الصوت" : "Mute"} onClick={() => { sound.setMuted(!mute); setMute(!mute); }}>
        <Icon d={mute ? "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6" : "M4 9v6h4l5 4V5L8 9zM17 8a5 5 0 0 1 0 8"} /></button>
      <button className="ib" aria-label={ar ? "الوضع الليلي" : "Dark mode"} onClick={theme}><Icon d="M20 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 11 11z" /></button>
    </div>
  );
}

export function Copy({ code, name }: { code: string; name: string }) {
  const [lang] = useLang();
  const [msg, setMsg] = useState("");
  const ar = lang === "ar";
  async function copy() {
    try { await navigator.clipboard.writeText(code); setMsg(ar ? "✓ الكود اتنسخ" : "✓ Code copied"); }
    catch { setMsg(ar ? "معرفناش ننسخ الكود" : "Could not copy the code"); }
    setTimeout(() => setMsg(""), 4000);
  }
  const icon = <Icon d="M9 9h11v11H9zM5 15H4V4h11v1" />;
  return (
    <>
      <button className="ib" onClick={copy} aria-label={`${ar ? "انسخ كود" : "Copy code for"} ${name}`}>{icon}</button>
      {msg && <div className="toast" role="status">{msg}<button className="ib" onClick={copy} aria-label={ar ? "انسخ تاني" : "Copy again"}>{icon}</button></div>}
    </>
  );
}

export function Pick({ label, options, onPick }: { label: string; options: { id: string; name: string }[]; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="pick" onKeyDown={(e) => e.key === "Escape" && setOpen(false)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" className="pickbtn" aria-expanded={open} onClick={() => setOpen(!open)}>{label}<Icon d={open ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} /></button>
      {open && <div className="menu">{options.map((o) => <button type="button" key={o.id} onClick={() => { setOpen(false); onPick(o.id); }}>{o.name}</button>)}</div>}
    </div>
  );
}

export const Church = () => (
  <><span className="logo" /><h1 className="church" dir="rtl" lang="ar">كنيسة الراعي الصالح بالسويس<br /><span>اجتماع الشباب (الصخرة)</span></h1></>
);
