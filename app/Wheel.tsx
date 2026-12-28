"use client";
import { useEffect, useRef, useState } from "react";
import { tick, unlock } from "../lib/sound";

const xy = (deg: number, r: number) => `${r * Math.sin((deg * Math.PI) / 180)},${-r * Math.cos((deg * Math.PI) / 180)}`;
type Props = { names: string[]; spin: string; stop: string; draw: () => Promise<string | null>; done: (name: string) => void };

export default function Wheel({ names, spin, stop, draw, done }: Props) {
  const [list, setList] = useState(names);
  const [angle, setAngle] = useState(0);
  const [phase, setPhase] = useState<"idle" | "spinning" | "stopping">("idle");
  const frame = useRef(0), pos = useRef(0), last = useRef(-1);
  const a = 360 / list.length;
  const under = (deg: number, n: number) => Math.floor(((360 - (deg % 360)) % 360) / (360 / n));
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function show(deg: number, n: number) {
    pos.current = deg; setAngle(deg);
    const i = under(deg, n);
    if (i !== last.current) { last.current = i; tick(); }
  }
  function start() {
    unlock(); setPhase("spinning");
    let before = performance.now();
    const loop = (now: number) => {
      show(pos.current + Math.max(0, now - before) * 0.6, list.length);
      before = now; frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  }
  async function halt() {
    setPhase("stopping");
    const winner = await draw(); // the server picks and saves here
    cancelAnimationFrame(frame.current);
    if (!winner) return setPhase("idle");
    const next = list.includes(winner) ? list : [...list, winner];
    setList(next);
    const from = pos.current, want = 360 - (next.indexOf(winner) + 0.5) * (360 / next.length);
    const distance = 1080 + ((((want - from) % 360) + 360) % 360), time = (3 * distance) / 0.6, t0 = performance.now();
    const slow = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / time));
      show(from + distance * (1 - (1 - k) ** 3), next.length);
      if (k < 1) frame.current = requestAnimationFrame(slow); else setTimeout(() => done(winner), 700);
    };
    frame.current = requestAnimationFrame(slow);
  }

  return (
    <div className="wheel">
      <p className="pointed">{list[under(angle, list.length)]}</p>
      <div className="arrow">▼</div>
      <svg viewBox="-105 -105 210 210" direction="ltr">
        <g transform={`rotate(${angle})`}>
          {list.map((n, i) => (
            <g key={n}>
              {list.length === 1 ? <circle r="100" fill="#8d1f2d" /> :
                <path d={`M0,0 L${xy(i * a, 100)} A100,100 0 ${a > 180 ? 1 : 0} 1 ${xy((i + 1) * a, 100)} Z`}
                  fill={i % 2 ? "#14533a" : "#8d1f2d"} stroke="#d9b45b" strokeWidth="0.5" />}
              <text transform={`rotate(${(i + 0.5) * a - 90}) translate(92,0)`} textAnchor="end" dominantBaseline="middle"
                fill="#fff" fontSize={Math.max(2.5, Math.min(9, a * 0.9))}>{n.length > 14 ? n.slice(0, 13) + "…" : n}</text>
            </g>
          ))}
        </g>
        <circle r="10" fill="#d9b45b" />
      </svg>
      <button disabled={phase === "stopping"} onClick={phase === "idle" ? start : halt}>{phase === "idle" ? spin : stop}</button>
    </div>
  );
}
