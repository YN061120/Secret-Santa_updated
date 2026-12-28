"use client";
import { useCallback, useEffect, useState } from "react";
import Gift, { type GiftState } from "./Gift";
import Wheel from "./Wheel";
import * as sound from "../lib/sound";

const T = {
  en: { title: "Secret Santa", intro: "A winter night, a secret, a gift.", next: "Next", code: "Your personal code", enter: "Enter", hello: "Welcome", spin: "Spin", stop: "Stop",
    closed: "The draw is not open yet.", again: "Check again", yours: "Your Secret Santa recipient is", budget: "Budget: up to 100 EGP", soon: "Gift submission is coming soon.",
    out: "Sign out", party: "Party in", wrong: "That code is not correct.", wait: "Too many tries. Wait 15 minutes.", stuck: "No valid name is available. Please tell the moderator.", server: "Something went wrong. Try again." },
  ar: { title: "سانتا السري", intro: "ليلة شتاء، وسر، وهدية.", next: "التالي", code: "الكود الشخصي", enter: "دخول", hello: "أهلاً", spin: "لف", stop: "قف",
    closed: "السحب لم يبدأ بعد.", again: "تحقق مرة أخرى", yours: "ستقدم هديتك إلى", budget: "الميزانية: حتى ١٠٠ جنيه", soon: "تسليم الهدية سيتاح قريباً.",
    out: "خروج", party: "باقي على الحفلة", wrong: "الكود غير صحيح.", wait: "محاولات كثيرة. انتظر ١٥ دقيقة.", stuck: "لا يوجد اسم متاح. من فضلك أبلغ المشرف.", server: "حدث خطأ. حاول مرة أخرى." },
};
type Me = { signedIn: boolean; partyAt: string | null; name?: string; open?: boolean; recipient?: string | null; wheel?: string[]; gift?: GiftState | null };

export default function Page() {
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [me, setMe] = useState<Me | null>(null);
  const [started, setStarted] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [mute, setMute] = useState(false);
  const [now, setNow] = useState(0);
  const t = T[lang];
  const say = (e: string) => setError(e in t ? e : "server");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setMe(await res.json());
    } catch { setError("server"); }
  }, []);
  useEffect(() => { void load(); setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); }, [load]);
  useEffect(() => { const i = setInterval(() => void fetch("/api/me", { cache: "no-store" }).catch(() => {}), 60000); return () => clearInterval(i); }, []);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; }, [lang]);

  async function post(body: object) {
    setError("");
    try {
      const res = await fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) { say(json.error); if (json.error === "closed" || json.error === "signin") await load(); return null; }
      return json as { recipient?: string };
    } catch { say("server"); return null; }
  }
  const minutes = me?.partyAt && now ? Math.floor((Date.parse(me.partyAt) - now) / 60000) : 0;

  return (
    <section className="center">
      <header>
        <button onClick={() => setLang(lang === "en" ? "ar" : "en")}>{lang === "en" ? "العربية" : "English"}</button>
        <button onClick={() => { sound.setMuted(!mute); setMute(!mute); }} aria-label="mute">{mute ? "🔇" : "🔊"}</button>
      </header>
      {minutes > 0 && <p className="count">{t.party} {Math.floor(minutes / 1440)}{lang === "ar" ? " يوم " : "d "}{Math.floor(minutes / 60) % 24}{lang === "ar" ? " ساعة " : "h "}{minutes % 60}{lang === "ar" ? " دقيقة" : "m"}</p>}
      <h1 className="rise">🎄 {t.title}</h1>
      {!me ? <p>…</p> : !me.signedIn ? (
        !started ? <><p className="rise">{t.intro}</p><button onClick={() => { sound.unlock(); setStarted(true); }}>{t.next}</button></> : <>
          <input dir="ltr" autoCapitalize="characters" autoComplete="off" placeholder={t.code} value={code} onChange={(e) => setCode(e.target.value)} />
          <button onClick={async () => { sound.unlock(); if (await post({ action: "login", code })) { setCode(""); await load(); } }}>{t.enter}</button>
        </>
      ) : (
        <>
          <h2>{t.hello}, {me.name}</h2>
          {me.recipient ? (
            <div className="card rise"><p>{t.yours}</p><p className="pointed">{me.recipient}</p><p>{t.budget}</p>{me.gift && <Gift lang={lang} giver={me.name!} recipient={me.recipient} gift={me.gift} reload={load} />}</div>
          ) : !me.open ? <><p>{t.closed}</p><button onClick={load}>{t.again}</button></>
            : me.wheel?.length ? <Wheel names={me.wheel} spin={t.spin} stop={t.stop}
                draw={async () => (await post({ action: "draw" }))?.recipient ?? null}
                done={(recipient) => { sound.bells(); setMe({ ...me, recipient }); void load(); }} />
              : <p>{t.stuck}</p>}
          <button onClick={async () => { await post({ action: "logout" }); setStarted(false); await load(); }}>{t.out}</button>
        </>
      )}
      {error && <p className="bad">{t[error as keyof typeof t]}</p>}
    </section>
  );
}
