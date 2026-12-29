"use client";
import { useState } from "react";
import type { GiftRow } from "./Gifts";

type Person = { id: string; name: string; code: string; stage: string };
export default function Main({ people, gifts, budget, act }: { people: Person[]; gifts: GiftRow[]; budget: number; act: (b: object) => Promise<boolean> }) {
  const [f, setF] = useState({ names: "", excl: "", budget: "", when: "" });
  const [codes, setCodes] = useState(false), [recv, setRecv] = useState(false), [busy, setBusy] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const sorted = [...gifts].sort((a, b) => a.recipient.localeCompare(b.recipient, "ar"));
  return (
    <>
      <div className="card">
        <h2>قرعة جديدة</h2>
        <label>أسماء المشاركين، كل اسم في سطر<textarea rows={5} value={f.names} onChange={set("names")} /></label>
        <label>استبعاد (اختياري): كل سطر اسمين بينهم فاصلة، في الاتجاهين<textarea rows={2} value={f.excl} onChange={set("excl")} /></label>
        <label>ميزانية الهدية بالجنيه<input inputMode="numeric" placeholder={String(budget)} value={f.budget} onChange={set("budget")} /></label>
        <label>ميعاد الحفلة (اختياري)<input type="datetime-local" value={f.when} onChange={set("when")} /></label>
        <button disabled={busy} onClick={async () => { setBusy(true); if (await act({ action: "draw", ...f })) setF({ names: "", excl: "", budget: "", when: "" }); setBusy(false); }}>اسحب وولّد الأكواد</button>
        <p className="small">اللي شاف نتيجته مش بتتغير. الباقي بيتوزع من جديد.</p>
      </div>
      <div className="card">
        <p>المشاركين: {people.length}، اتوزع: {gifts.length}، الهدايا الجاهزة: {gifts.filter((g) => g.submitted_at).length}</p>
        <button className="ghost" onClick={() => setCodes(!codes)}>عرض قائمة الناس بالأكواد</button>
        {codes && people.map((p) => <div key={p.id} className="row"><span>{p.name}</span><b className="code" dir="ltr">{p.code}</b><span className="small">{p.stage === "Never logged in" ? "لسه" : "دخل"}</span></div>)}
        <button className="ghost" onClick={() => setRecv(!recv)}>عرض قائمة الهدايا حسب المستلم</button>
        {recv && sorted.map((g) => <div key={g.giver_id} className="row"><b>{g.recipient}</b><span>{g.submitted_at ? "هديته جاهزة" : "لسه"}</span>{g.photo_token && <a href={`/api/photo/${g.photo_token}`} target="_blank"><img className="thumb" src={`/api/photo/${g.photo_token}`} alt="" /></a>}</div>)}
        <button className="ghost" onClick={() => navigator.clipboard.writeText(people.map((p) => `${p.name}: ${p.code}`).join("\n"))}>نسخ الأسماء والأكواد</button>
        <button className="ghost" onClick={() => confirm("مسح القرعة كلها وصور الهدايا؟") && act({ action: "clear" })}>مسح القرعة</button>
      </div>
    </>
  );
}
