"use client";
import { useEffect, useState } from "react";
import { tick } from "../lib/sound";

const xy = (d: number) => `${100 * Math.sin((d * Math.PI) / 180)},${-100 * Math.cos((d * Math.PI) / 180)}`;

// Names stay covered: the other names never reach the browser.
export default function Wheel({ count, done }: { count: number; done: () => void }) {
  const n = Math.min(12, Math.max(6, count)), a = 360 / n;
  const [angle, setAngle] = useState(0);
  useEffect(() => {
    const go = setTimeout(() => setAngle(1800 + Math.random() * 360), 50);
    const clicks = setInterval(tick, 160);
    const end = setTimeout(() => { clearInterval(clicks); done(); }, 3100);
    return () => { clearTimeout(go); clearTimeout(end); clearInterval(clicks); };
  }, []);
  return (
    <div className="wheel">
      <p className="pointed">بنلف العجلة…</p>
      <div className="arrow">▼</div>
      <svg viewBox="-105 -105 210 210" direction="ltr">
        <g style={{ transform: `rotate(${angle}deg)`, transition: "transform 3s cubic-bezier(.2,.7,.2,1)" }}>
          {Array.from({ length: n }, (_, i) => (
            <g key={i}>
              <path d={`M0,0 L${xy(i * a)} A100,100 0 0 1 ${xy((i + 1) * a)} Z`} fill={i % 2 ? "#14533a" : "#8d1f2d"} stroke="#d9b45b" strokeWidth=".5" />
              <text transform={`rotate(${(i + 0.5) * a}) translate(0,-72)`} textAnchor="middle" fontSize="18">🎁</text>
            </g>
          ))}
        </g>
        <circle r="12" fill="#d9b45b" />
      </svg>
    </div>
  );
}
