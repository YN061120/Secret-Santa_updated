"use client";
import { useEffect, useState } from "react";
import * as sound from "../lib/sound";

const Lights = ({ side }: { side: string }) => (
  <svg className={`lights ${side}`} width="180" height="54" aria-hidden="true">
    <path d="M0 8Q85 54 180 4" fill="none" stroke="#31594a" strokeWidth="2" />
    {[[22, 24, "#e23b4e"], [60, 34, "#f6bd3f"], [100, 31, "#1f9d66"], [140, 19, "#3b82c4"]].map(([x, y, c]) => <circle key={x} cx={x} cy={y} r="6" fill={String(c)} style={{ color: String(c) }} />)}
  </svg>
);

export default function Decor() {
  const [flakes, setFlakes] = useState<React.CSSProperties[]>([]);
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem("theme"); } catch {}
    document.documentElement.dataset.theme = saved ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setFlakes(Array.from({ length: 20 }, () => ({ left: `${Math.random() * 98}%`, fontSize: 8 + Math.random() * 12, animationDuration: `${10 + Math.random() * 12}s`, animationDelay: `${-Math.random() * 20}s` })));
    return () => sound.stopMusic();
  }, []);
  return <><Lights side="l" /><Lights side="r" /><div className="snow" aria-hidden="true">{flakes.map((s, i) => <span key={i} style={s}>❄</span>)}</div></>;
}
