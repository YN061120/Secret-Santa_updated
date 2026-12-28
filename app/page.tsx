"use client";
import { useCallback, useEffect, useState } from "react";
import Gift, { type GiftState } from "./Gift";
import Wheel from "./Wheel";
import * as sound from "../lib/sound";
import Countdown from "./Countdown";
import { useLang } from "../lib/lang";

const T = {
  en: { title: "Secret Santa", merry: "Merry Christmas, buddy", intro: "Pop your code in and find out who you're buying a gift for 😉", next: "Let's go", mod: "Login as Moderator", code: "Type your code here", enter: "Enter", hello: "Merry Christmas", spin: "Spin the wheel, buddy", stop: "Brake!",
    closed: "The draw is not open yet.", again: "Check again", yours: "Your Secret Santa recipient is", budget: "Budget: up to 100 EGP", soon: "Gift submission is coming soon.",
    out: "Sign out", party: "Party in", wrong: "That code is not correct.", wait: "Too many tries. Wait 15 minutes.", stuck: "No valid name is available. Please tell the moderator.", server: "Something went wrong. Try again." },
  ar: { title: "سانتا السري", merry: "ماري كريسماس يصاحبي", intro: "دخل كودك هنا واعرف هتجيب هديتك لمني 😉", next: "يلا بينا", mod: "دخول المشرف", code: "اكتب الكود بتاعك هنا", enter: "دخّلني", hello: "ماري كريسماس يا", spin: "لف العجله يصاحبي", stop: "فارمللل",
    closed: "السحب لسه مفتحش.", again: "بص تاني كده", yours: "هديتك رايحة لـ", budget: "الميزانية: لحد ١٠٠ جنيه", soon: "تسليم الهدية هيفتح قريب.",
    out: "اخرج", party: "فاضل على الحفلة", wrong: "الكود ده مش مظبوط.", wait: "جرّبت كتير أوي. استنى ربع ساعة.", stuck: "مفيش اسم متاح دلوقتي. قول للمشرف.", server: "حصلت حاجة غلط. جرّب تاني." },
};
type Me = { signedIn: boolean; partyAt: string | null; name?: string; open?: boolean; recipient?: string | null; wheel?: string[]; gift?: GiftState | null };

export default function Page() {
  const [lang, setLang] = useLang();
  const [me, setMe] = useState<Me | null>(null);
  const [started, setStarted] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [mute, setMute] = useState(false);
  const t = T[lang];
  const say = (e: string) => setError(e in t ? e : "server");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setMe(await res.json());
    } catch { setError("server"); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const i = setInterval(() => void fetch("/api/me", { cache: "no-store" }).catch(() => {}), 60000); return () => clearInterval(i); }, []);

  async function post(body: object) {
    setError("");
    try {
      const res = await fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) { say(json.error); if (json.error === "closed" || json.error === "signin") await load(); return null; }
      return json as { recipient?: string };
    } catch { say("server"); return null; }
  }

  return (
    <section className="center">
      <header>
        <button onClick={() => setLang(lang === "en" ? "ar" : "en")}>{lang === "en" ? "العربية" : "English"}</button>
        <button onClick={() => { sound.setMuted(!mute); setMute(!mute); }} aria-label={lang === "ar" ? (mute ? "شغّل الصوت" : "اقفل الصوت") : mute ? "Unmute sounds" : "Mute sounds"} aria-pressed={mute}>{mute ? "🔇" : "🔊"}</button>
      </header>
      <Countdown at={me?.partyAt} lang={lang} label={t.party} />
      <div className="church"><span className="logo" /><p dir="rtl" lang="ar">كنيسة الراعي الصالح بالسويس<br />اجتماع الشباب (الصخرة)</p></div>
      <h1 className="rise">🎄 {t.title}</h1>
      {!me ? <p>…</p> : !me.signedIn ? (
        !started ? <><h2 className="rise">{t.merry}</h2><p>{t.intro}</p><button onClick={() => { sound.unlock(); setStarted(true); }}>{t.next}</button><a className="modlink" href="/moderator">{t.mod}</a></> : <>
          <p>{t.intro}</p>
          <h2><label htmlFor="code">{t.code}</label></h2>
          <input id="code" dir="ltr" autoCapitalize="characters" autoComplete="off" placeholder="XXXX-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} />
          <button onClick={async () => { sound.unlock(); if (await post({ action: "login", code })) { setCode(""); await load(); } }}>{t.enter}</button>
        </>
      ) : (
        <>
          <h2>{t.hello}{lang === "ar" ? " " : ", "}{me.name}</h2>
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
