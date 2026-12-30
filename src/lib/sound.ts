// Game sound effects synthesized with the Web Audio API. Browser-only: call from effects and event handlers.
import { useApp } from "./store";

let ctx: AudioContext | null = null;
let engine: { osc: OscillatorNode; gain: GainNode } | null = null;

const enabled = () => typeof window !== "undefined" && useApp.getState().sound;

/** Creates or resumes the audio context. Call from a tap so the browser allows sound. */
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
  win() {
    unlockSound();
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(f, i === 3 ? 0.45 : 0.14, "triangle", 0.13, i * 0.12),
    );
  },
  crash() {
    if (!enabled() || !ctx) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1800, t);
    lp.frequency.exponentialRampToValueAtTime(120, t + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    src.connect(lp).connect(g).connect(ctx.destination);
    src.start(t);
    tone(140, 0.5, "sine", 0.3, 0, 38);
  },
  /** Engine hum for crash games; the pitch follows the multiplier. */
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
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
    osc.stop(ctx.currentTime + 0.2);
  },
};

export function setSound(on: boolean) {
  useApp.setState({ sound: on });
  if (on) sfx.click();
  else sfx.engineStop();
}
