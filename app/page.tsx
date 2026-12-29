"use client";
import { useCallback, useEffect, useState } from "react";
import Gift, { type GiftState } from "./Gift";
import Wheel from "./Wheel";
import * as sound from "../lib/sound";
import Countdown from "./Countdown";
import { Tools, Copy, Church } from "./ui";
import { useLang } from "../lib/lang";

const T = {
  en: { title: "Secret Santa", merry: "Merry Christmas, buddy", intro: "Pop your code in and find out who you're buying a gift for 😉", next: "Let's go", mod: "Login as Moderator", code: "Type your code here", enter: "Enter", hello: "Merry Christmas", spin: "Spin the wheel, buddy", stop: "Brake!",
    closed: "The draw is not open yet.", again: "Check again", yours: "Your Secret Santa recipient is", budget: "Budget: up to 100 EGP", soon: "Gift submission is coming soon.",
    out: "Sign out", yourCode: "Your code", give: "You are giving your gift to", photo: "Take a photo of the gift as you will hand it over", party: "Party in", wrong: "That code is not correct.", wait: "Too many tries. Wait 15 minutes.", stuck: "No valid name is available. Please tell the moderator.", server: "Something went wrong. Try again." },
  ar: { title: "سانتا السري", merry: "ماري كريسماس يصاحبي", intro: "دخل كودك هنا واعرف هتجيب هديتك لمني 😉", next: "يلا بينا", mod: "دخول المشرف", code: "اكتب الكود بتاعك هنا", enter: "دخّلني", hello: "ماري كريسماس يا", spin: "لف العجله يصاحبي", stop: "فارمللل",
    closed: "السحب لسه مفتحش.", again: "بص تاني كده", yours: "هديتك رايحة لـ", budget: "الميزانيه لحد 100 جنيه", soon: "تسليم الهدية هيفتح قريب.",
    out: "اخرج", yourCode: "الكود بتاعك", give: "انت هتدي هديتك ل", photo: "صور الهديه بالشكل الي انت هتسلمه بيه", party: "فاضل على الحفلة", wrong: "الكود ده مش مظبوط.", wait: "جرّبت كتير أوي. استنى ربع ساعة.", stuck: "مفيش اسم متاح دلوقتي. قول للمشرف.", server: "حصلت حاجة غلط. جرّب تاني." },
};
type Me = { signedIn: boolean; partyAt: string | null; name?: string; code?: string; budget?: number; seen?: boolean; count?: number; recipient?: string | null; gift?: GiftState | null };

export default function Page() {
  const [lang] = useLang();
  const [me, setMe] = useState<Me | null>(null);
  const [started, setStarted] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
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

  const signed = !!me?.signedIn;
  return (
    <div className={`page center ${signed ? "in" : "out"}`}>
      <header><Church /><Tools /></header>
      <img className="santa" src="/santa.png" alt="سانتا" /><p className="welcome" dir="ltr">Welcome <b>2027</b></p>
      <div className="cols">
          <Countdown at={me?.partyAt} lang={lang} label={t.party} />
          
        <div className="card">
          {!me ? <p>…</p> : !signed ? (
            !started ? <><h2>{t.merry}</h2><p>{t.intro}</p><button onClick={() => { sound.unlock(); setStarted(true); }}>{t.next}</button><a className="modlink" href="/moderator">{t.mod}</a></> : <>
              <h2><label htmlFor="code">{t.code}</label></h2><p>{t.intro}</p>
              <input id="code" dir="ltr" autoCapitalize="characters" autoComplete="off" placeholder="XXXX-XXXX" maxLength={14} value={code} onChange={(e) => setCode(e.target.value)} />
              <button onClick={async () => { sound.unlock(); if (await post({ action: "login", code })) { setCode(""); await load(); } }}>{t.enter}</button>
            </>
          ) : !me.recipient ? <><p>{t.closed}</p><button onClick={load}>{t.again}</button></>
            : !me.seen ? <Wheel count={me.count!} done={() => { sound.bells(); setMe({ ...me, seen: true }); void post({ action: "seen" }); }} />
            : <div className="rise"><h2 className="big">{t.yours}</h2><p className="pointed">{me.recipient}</p></div>}
          {error && <p className="bad" role="alert">{t[error as keyof typeof t]}</p>}
        </div>
        {signed && me.recipient && me.seen && <div className="card big rise">
          <p><b>{t.hello}{lang === "ar" ? " " : ", "}{me.name}</b></p>
          <p>{t.give} <b>{me.recipient}</b></p>
          <p>{lang === "ar" ? `الميزانيه لحد ${me.budget} جنيه` : `Budget: up to ${me.budget} EGP`}</p>
          {me.gift && <Gift lang={lang} recipient={me.recipient} gift={me.gift} reload={load} />}
        </div>}
        {signed && <div className="card">
          {!me.recipient && <h2>{t.hello}{lang === "ar" ? " " : ", "}{me.name}</h2>}
          {me.code && <div className="row"><span>{t.yourCode}</span><b className="code" dir="ltr">{me.code}</b><Copy code={me.code} name={me.name!} /></div>}
          <button onClick={async () => { await post({ action: "logout" }); setStarted(false); await load(); }}>{t.out}</button>
        </div>}
      </div>
    </div>
  );
}
