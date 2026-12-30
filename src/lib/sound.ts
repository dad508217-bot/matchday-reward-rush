// Game sound effects and voiceovers synthesized in the browser (Web Audio + Speech).
import { useApp } from "./store";

let ctx: AudioContext | null = null;
let engine: { osc: OscillatorNode; gain: GainNode } | null = null;

const enabled = () => typeof window !== "undefined" && useApp.getState().sound;

export function unlockSound() {
  if (typeof window === "undefined") return null;
  const C =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return null;
  ctx ??= new C();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType,
  vol: number,
  delay = 0,
  slideTo?: number,
) {
  if (!enabled() || !ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number, from: number, to: number, delay = 0) {
  if (!enabled() || !ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(from, t);
  lp.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  src.connect(lp).connect(g).connect(ctx.destination);
  src.start(t);
}

const PHRASES: Record<string, string> = {
  win: "Winner!",
  big: "Big Win!",
  jackpot: "Jackpot!",
  goal: "Goal!",
};

/** Energetic synthetic voiceover; silently no-ops when muted or unsupported. */
export function voice(kind: keyof typeof PHRASES | string) {
  const text = PHRASES[kind] ?? kind;
  if (!enabled() || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.12;
    u.pitch = 1.25;
    u.volume = 0.9;
    window.speechSynthesis.speak(u);
  } catch {
    /* speech unavailable */
  }
}

export const sfx = {
  click() {
    unlockSound();
    tone(620, 0.05, "square", 0.04);
  },
  coin() {
    unlockSound();
    tone(988, 0.09, "triangle", 0.14);
    tone(1319, 0.32, "triangle", 0.14, 0.08);
  },
  clink() {
    unlockSound();
    tone(1760, 0.06, "triangle", 0.1);
    tone(2093, 0.12, "sine", 0.08, 0.04);
  },
  win() {
    unlockSound();
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(f, i === 3 ? 0.45 : 0.14, "triangle", 0.13, i * 0.12),
    );
  },
  jackpot() {
    unlockSound();
    [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) =>
      tone(f, i > 5 ? 0.7 : 0.15, "triangle", 0.13, i * 0.09),
    );
  },
  crash() {
    if (!enabled()) return;
    unlockSound();
    noise(0.6, 0.35, 1800, 120);
    tone(140, 0.5, "sine", 0.3, 0, 38);
  },
  boom() {
    if (!enabled()) return;
    unlockSound();
    noise(0.5, 0.3, 900, 80);
  },
  tick() {
    unlockSound();
    tone(1200, 0.025, "square", 0.03);
  },
  pour() {
    unlockSound();
    noise(0.7, 0.13, 500, 1400);
    tone(240, 0.6, "sine", 0.04, 0, 520);
  },
  shuffle() {
    unlockSound();
    for (let i = 0; i < 7; i++) noise(0.07, 0.16, 2400, 900, i * 0.09);
  },
  kick() {
    unlockSound();
    noise(0.18, 0.35, 800, 150);
    tone(110, 0.28, "sine", 0.3, 0, 48);
  },
  bounce() {
    unlockSound();
    tone(740, 0.05, "sine", 0.06, 0, 540);
  },
  spin() {
    unlockSound();
    for (let i = 0; i < 10; i++) tone(860, 0.03, "square", 0.035, i * 0.07);
  },
  whoosh() {
    unlockSound();
    noise(0.35, 0.12, 300, 2400);
  },
  engineStart() {
    sfx.engineStop();
    if (!enabled() || !ctx || ctx.state !== "running") return;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 70;
    lp.type = "lowpass";
    lp.frequency.value = 700;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.4);
    osc.connect(lp).connect(gain).connect(ctx.destination);
    osc.start();
    engine = { osc, gain };
  },
  engineSet(mult: number) {
    if (!engine || !ctx) return;
    engine.osc.frequency.setTargetAtTime(
      70 + Math.log(Math.max(1, mult)) * 110,
      ctx.currentTime,
      0.08,
    );
  },
  engineStop() {
    if (!engine || !ctx) return;
    const { osc, gain } = engine;
    engine = null;
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      /* already stopped */
    }
  },
};

export function setSound(on: boolean) {
  useApp.setState({ sound: on });
  if (!on && typeof window !== "undefined" && "speechSynthesis" in window)
    window.speechSynthesis.cancel();
  if (on) sfx.click();
  else sfx.engineStop();
}
