// Sounds are generated in the browser; no audio files.
let ctx: AudioContext | null = null;
export let muted = false;
export const setMuted = (m: boolean) => { muted = m; };
export function unlock() { ctx ??= new AudioContext(); void ctx.resume(); }
function tone(freq: number, at: number, length: number, volume: number) {
  if (muted || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.frequency.value = freq;
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + length);
}
export const tick = () => tone(900, 0, 0.04, 0.12);
export const bells = () => { for (let i = 0; i < 10; i++) { tone(2100, i * 0.12, 0.2, 0.06); tone(2800, i * 0.12, 0.15, 0.04); } };
export const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.5, 0.1));
