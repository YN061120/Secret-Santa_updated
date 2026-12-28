"use client";
import { useState } from "react";
import * as sound from "../lib/sound";

export type GiftState = { token: string | null; submittedAt: string | null; drawnAt: string };
const T = {
  en: { submit: "Submit gift", bought: "I have bought the gift", pick: "Add a photo of the gift", busy: "Uploading…", done: "Gift submitted", from: "From", to: "To", date: "Date", fail: "Upload failed. Try another photo." },
  ar: { submit: "سلّم الهدية", bought: "جبت الهدية خلاص", pick: "حط صورة الهدية", busy: "بنرفع الصورة…", done: "الهدية اتسلمت 🎉", from: "من", to: "إلى", date: "التاريخ", fail: "الصورة مترفعتش. جرّب واحدة تانية." },
};

async function compress(file: File) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1400 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad()), "image/jpeg", 0.8));
}

export default function Gift({ lang, giver, recipient, gift, reload }: { lang: "en" | "ar"; giver: string; recipient: string; gift: GiftState; reload: () => Promise<void> }) {
  const t = T[lang];
  const [open, setOpen] = useState(false);
  const [bought, setBought] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const send = async (body: BodyInit, type: string) => {
    setBusy(true); setError(false);
    try {
      const res = await fetch("/api/gift", { method: "POST", headers: { "Content-Type": type }, body });
      if (!res.ok) throw new Error();
      await reload(); return true;
    } catch { setError(true); return false; } finally { setBusy(false); }
  };
  const photo = gift.token && <img className="photo" src={`/api/photo/${gift.token}`} alt="" />;

  if (gift.submittedAt) return (
    <div className="receipt rise">
      <div className="tick">✓</div>
      <h3>{t.done}</h3>
      <dl>
        <dt>{t.from}</dt><dd>{giver}</dd>
        <dt>{t.to}</dt><dd>{recipient}</dd>
        <dt>{t.date}</dt><dd>{new Date(gift.submittedAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", { timeZone: "Africa/Cairo" })}</dd>
      </dl>
      {photo}
    </div>
  );
  if (!open) return <button onClick={() => setOpen(true)}>{t.submit}</button>;
  return (
    <div className="card">
      <label><input type="checkbox" checked={bought} onChange={(e) => setBought(e.target.checked)} /> {t.bought}</label>
      <p>{t.pick}</p>
      <input type="file" accept="image/*" disabled={busy} onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try { await send(await compress(file), "image/jpeg"); } catch { setError(true); }
      }} />
      {photo}
      {busy && <p>{t.busy}</p>}
      {error && <p className="bad">{t.fail}</p>}
      <button disabled={!bought || !gift.token || busy} onClick={async () => { sound.unlock(); if (await send(JSON.stringify({ bought: true }), "application/json")) sound.kaching(); }}>{t.submit}</button>
    </div>
  );
}
