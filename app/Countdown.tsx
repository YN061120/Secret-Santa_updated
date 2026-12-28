"use client";
import { useEffect, useState } from "react";

export default function Countdown({ at, lang, label }: { at?: string | null; lang: string; label: string }) {
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const s = at && now ? Math.floor((Date.parse(at) - now) / 1000) : 0;
  if (s <= 0) return null;
  const units = lang === "ar" ? ["يوم", "ساعة", "دقيقة", "ثانية"] : ["days", "hours", "minutes", "seconds"];
  return (
    <div className="count">
      <p>{label}</p>
      <div>{[Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((n, i) => <span key={i}><b>{n}</b>{units[i]}</span>)}</div>
    </div>
  );
}
