// Sounds are generated in the browser; no audio files.
let ctx: AudioContext | null = null;
export let muted = false;
export const setMuted = (m: boolean) => { muted = m; };
export function unlock() { try { ctx ??= new AudioContext(); void ctx.resume(); } catch {} }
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

// Calm loop of "Jingle Bells" (public domain), generated like the other sounds. Mute silences it too.
const TUNE = [659,659,659,0,659,659,659,0,659,784,523,587,659,0,0,0,698,698,698,698,698,659,659,659,659,587,587,659,587,0,784,0];
let timer: ReturnType<typeof setInterval> | undefined;
export function stopMusic() { clearInterval(timer); timer = undefined; }
export function startMusic() {
  try {
    unlock(); stopMusic();
    let i = 0;
    timer = setInterval(() => { const f = TUNE[i++ % TUNE.length]; if (f) tone(f, 0, 0.9, 0.035); }, 420);
    return true;
  } catch { return false; }
}
export function kaching() {
  try { tone(1319, 0, 0.09, 0.12); tone(1976, 0.09, 0.6, 0.12); tone(2637, 0.09, 0.5, 0.06); } catch {}
}
