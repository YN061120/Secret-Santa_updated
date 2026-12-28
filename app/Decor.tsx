"use client";
import { useEffect, useState } from "react";
import { useLang } from "../lib/lang";
import * as sound from "../lib/sound";

export default function Decor() {
  const [lang] = useLang();
  const [dark, setDark] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [flakes, setFlakes] = useState<React.CSSProperties[]>([]);
  const ar = lang === "ar";
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem("theme"); } catch {}
    const d = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(d); document.documentElement.dataset.theme = d ? "dark" : "light";
    setFlakes(Array.from({ length: 22 }, () => ({ left: `${Math.random() * 98}%`, fontSize: 8 + Math.random() * 14, animationDuration: `${9 + Math.random() * 12}s`, animationDelay: `${-Math.random() * 20}s` })));
    return () => sound.stopMusic();
  }, []);
  function theme() {
    const d = !dark; setDark(d);
    document.documentElement.dataset.theme = d ? "dark" : "light";
    try { localStorage.setItem("theme", d ? "dark" : "light"); } catch {}
  }
  function music() {
    if (playing) { sound.stopMusic(); setPlaying(false); }
    else setPlaying(sound.startMusic());
  }
  return (
    <>
      <div className="lights" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</div>
      <div className="snow" aria-hidden="true">{flakes.map((s, i) => <span key={i} style={s}>{i % 3 ? "❄" : "✦"}</span>)}</div>
      <nav className="tools">
        <button onClick={music} aria-pressed={playing}>{playing ? "⏸" : "🎵"} {playing ? (ar ? "وقّف المزيكا" : "Pause music") : ar ? "شغّل المزيكا" : "Play music"}</button>
        <button onClick={theme} aria-pressed={dark}>{dark ? "☀️" : "🌙"} {dark ? (ar ? "نوّرها" : "Light") : ar ? "ليّلها" : "Dark"}</button>
      </nav>
    </>
  );
}
