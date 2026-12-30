import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Dices, Play, RotateCcw } from "lucide-react";
import { fmt, clampStake } from "@/lib/rules";
import { sfx, voice, unlockSound } from "@/lib/sound";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  CHEST_PAYOUTS,
  CHEST_PICK,
  COINFLIP_PAYOUT,
  CUP_PAYOUT,
  DICE_PAYOUT,
  KENO_PAYOUTS,
  KENO_SPOTS,
  PENALTY_PAYOUT,
  PLINKO_PAYOUTS,
  SLOT_SYMBOLS,
  WHEEL_PAYOUTS,
  cardLabel,
  cardValue,
  crashPoint,
  drawCard,
  hiLoPayout,
  hiLoProbability,
  kenoDraw,
  limboTarget,
  plinkoDrop,
  rollDie,
  round2,
  slotsSpin,
  stonesMultiplier,
  towerMultiplier,
} from "@/lib/gameMath";
import { btnGold, btnPrimary } from "../ui";
import { GameShell, StakeControl, celebrate, takeStake } from "./common";
import type { GameKind } from "@/lib/data";

type GameProps = { id: GameKind; name: string; emoji: string };

const Action = ({
  label,
  onClick,
  disabled,
  reset,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  reset?: boolean;
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={() => {
      unlockSound();
      sfx.click();
      onClick();
    }}
    className={cn(
      reset ? btnPrimary : btnGold,
      "mt-2 h-12 w-full text-base font-black disabled:opacity-40",
    )}
  >
    {reset ? <RotateCcw className="mr-2 inline size-4" /> : <Play className="mr-2 inline size-4" />}
    {label}
  </button>
);

const Banner = ({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "win" | "lose";
}) => (
  <p
    role="status"
    className={cn(
      "rounded-xl border px-3 py-2 text-center text-sm font-bold",
      tone === "win" && "border-primary/50 bg-primary/10 text-primary",
      tone === "lose" && "border-destructive/50 bg-destructive/10 text-destructive",
      tone === "info" && "border-gold/35 bg-gold/10 text-gold",
    )}
  >
    {children}
  </p>
);

const Stage = ({ children, className }: { children: ReactReactNode; className?: string }) => (
  <div className={cn("flex flex-1 flex-col items-center justify-center gap-3 p-4", className)}>
    {children}
  </div>
);

type ReactReactNode = ReactNode;

/** Shared stake/result controls for simple instant games. */
function Simple({
  stake,
  setStake,
  busy,
  label,
  onPlay,
  children,
  canPlay = true,
}: {
  stake: number;
  setStake: (n: number) => void;
  busy: boolean;
  label: string;
  onPlay: () => void;
  children: ReactNode;
  canPlay?: boolean;
}) {
  return (
    <>
      <Stage>{children}</Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={busy} />
        <Action label={label} onClick={onPlay} disabled={busy || !canPlay} />
      </div>
    </>
  );
}

function CrashGame({
  name,
  emoji,
  variant,
}: {
  name: string;
  emoji: string;
  variant: "buna" | "jet";
}) {
  const [stake, setStake] = useState(10);
  const [phase, setPhase] = useState<"idle" | "run" | "over">("idle");
  const [mult, setMult] = useState(1);
  const [crashAt, setCrashAt] = useState(1);
  const [note, setNote] = useState("Place your stake and pour the Buna / launch the jet.");
  const frame = useRef(0);
  const startAt = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const start = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    const at = crashPoint(Math.random());
    setCrashAt(at);
    setMult(1);
    setPhase("run");
    setNote(
      variant === "buna"
        ? "Pouring… cash out before overflow!"
        : "Flying… cash out before it crashes!",
    );
    if (variant === "buna") sfx.pour();
    else {
      sfx.whoosh();
      sfx.engineStart();
    }
    startAt.current = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - startAt.current) / 1000;
      const m = Math.exp(0.24 * elapsed);
      if (m >= at) {
        const crashed = round2(at);
        setMult(crashed);
        setPhase("over");
        sfx.engineStop();
        sfx.crash();
        setNote(`Crashed at ${crashed.toFixed(2)}x — round lost`);
        celebrate(0, `${name} crashed at ${crashed.toFixed(2)}x`);
        return;
      }
      setMult(m);
      sfx.engineSet(m);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const cashout = () => {
    if (phase !== "run") return;
    cancelAnimationFrame(frame.current);
    sfx.engineStop();
    const m = round2(Math.max(1, mult));
    const amount = round2(stake * m);
    setPhase("over");
    setNote(`Cashed out at ${m.toFixed(2)}x — won ${fmt(amount)} ETB`);
    celebrate(amount, `${name} @ ${m.toFixed(2)}x`, m >= 5);
  };

  const pct = Math.min(100, Math.max(0, (mult / Math.max(crashAt, 1.01)) * 100));
  return (
    <>
      <Stage>
        {variant === "buna" ? (
          <div className="buna-scene" aria-hidden="true">
            <div className="buna-pot">☕</div>
            <div className="buna-cup" style={{ transform: `translateY(${-pct * 0.35}px)` }}>
              {pct > 78 ? "💥" : "🫖"}
            </div>
            <div className="buna-steam" />
          </div>
        ) : (
          <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-[#0b1224] to-[#1a1030]">
            <div className="absolute inset-0 opacity-40 [background:radial-gradient(circle_at_20%_80%,#22d3ee,transparent_45%)]" />
            <div
              className="absolute text-5xl transition-transform duration-75"
              style={{
                left: `${8 + pct * 0.65}%`,
                bottom: `${8 + pct * 0.45}%`,
                transform: `rotate(-18deg) scale(1.1)`,
              }}
            >
              {phase === "over" && mult >= crashAt ? "💥" : "✈️"}
            </div>
            {pct > 10 && (
              <div
                className="absolute bottom-2 left-4 right-4 h-1.5 rounded-full bg-gradient-to-r from-primary/80 to-gold"
                style={{ width: `${pct * 0.8}%` }}
              />
            )}
          </div>
        )}
        <p className="text-5xl font-black tabular-nums gold-text drop-shadow-[0_0_18px_rgba(245,197,66,.55)]">
          {mult.toFixed(2)}x
        </p>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          {emoji} {name} · 96% RTP
        </p>
        <Banner
          tone={
            phase === "over" && note.includes("won") ? "win" : phase === "over" ? "lose" : "info"
          }
        >
          {note}
        </Banner>
      </Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={phase === "run"} />
        {phase === "run" ? (
          <Action
            label={`Cash Out ${fmt(round2(stake * Math.max(1, mult)))} ETB`}
            onClick={cashout}
            reset
          />
        ) : (
          <Action label={phase === "idle" ? "Start Round" : "Play Again"} onClick={start} />
        )}
      </div>
    </>
  );
}

function Cups({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [busy, setBusy] = useState(false);
  const [gold, setGold] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [order, setOrder] = useState([0, 1, 2]);
  const [note, setNote] = useState("Pick 1 of 3 cups to find the golden coin. 2.88x payout.");

  const start = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setPicked(null);
    setGold(Math.floor(Math.random() * 3));
    setNote("Shuffling cups at high speed…");
    sfx.shuffle();
    let flips = 0;
    const timer = window.setInterval(() => {
      setOrder((o) => {
        const n = [...o];
        const [a, b] = [Math.floor(Math.random() * 3), Math.floor(Math.random() * 3)];
        if (a !== b) [n[a]!, n[b]!] = [n[b]!, n[a]!];
        return n;
      });
      flips++;
      if (flips >= 9) {
        window.clearInterval(timer);
        setBusy(false);
        setNote("Cups settled! Pick one now.");
      }
    }, 100);
  };

  const pick = (position: number) => {
    if (busy || gold === null || picked !== null) return;
    const cupIndex = order[position]!;
    setPicked(cupIndex);
    const won = cupIndex === gold;
    if (won) {
      sfx.clink();
      celebrate(round2(stake * CUP_PAYOUT), `${name} 3-Cup Gold`, true, "win");
      setNote(`Gold coin found! Won ${fmt(round2(stake * CUP_PAYOUT))} ETB`);
    } else {
      sfx.boom();
      celebrate(0, "Empty cup — try again");
      setNote("Empty cup! The gold coin was elsewhere.");
    }
  };

  return (
    <>
      <Stage>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          🥇 {name} · 96% RTP · Payout {CUP_PAYOUT}x
        </p>
        <div className="flex gap-4 py-4">
          {order.map((cup, pos) => {
            const chosen = picked === pos;
            const revealed = picked !== null;
            return (
              <button
                key={pos}
                type="button"
                aria-label={`Cup ${pos + 1}`}
                disabled={busy || gold === null || picked !== null}
                onClick={() => pick(pos)}
                className={cn(
                  "cup-shell tap grid h-28 w-24 place-items-center rounded-b-[2rem] rounded-t-xl border-2 text-4xl transition-all duration-200",
                  busy && "cup-shuffling",
                  chosen && "scale-110 border-gold bg-gold/20",
                  !chosen && revealed && "opacity-70",
                )}
              >
                {revealed && cup === gold ? "🪙" : revealed && chosen ? "🫙" : "🥤"}
              </button>
            );
          })}
        </div>
        <Banner tone={note.includes("Won") ? "win" : note.includes("Empty") ? "lose" : "info"}>
          {note}
        </Banner>
      </Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={busy} />
        <Action
          label={gold === null ? "Start & Shuffle" : "New Round"}
          onClick={start}
          disabled={busy}
        />
      </div>
    </>
  );
}

function Penalty({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [busy, setBusy] = useState(false);
  const [corner, setCorner] = useState<number | null>(null);
  const [keeper, setKeeper] = useState<number | null>(null);
  const [note, setNote] = useState("Choose a corner of the net to beat the goalkeeper.");
  const corners = ["Left", "Center", "Right"];

  const shoot = (c: number) => {
    if (busy) return;
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    const k = Math.floor(Math.random() * 3);
    setCorner(c);
    setKeeper(k);
    setBusy(true);
    setNote("Kicking…");
    sfx.kick();
    window.setTimeout(() => {
      setBusy(false);
      if (k !== c) {
        sfx.win();
        voice("goal");
        celebrate(round2(stake * PENALTY_PAYOUT), `${name} GOAL!`, true, "goal");
        setNote(`GOAL! Keeper went ${corners[k]}. Won ${fmt(round2(stake * PENALTY_PAYOUT))} ETB`);
      } else {
        sfx.boom();
        celebrate(0, "Saved by the keeper!");
        setNote(`Saved! Keeper guessed ${corners[k]}.`);
      }
    }, 650);
  };

  return (
    <>
      <Stage>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          ⚽ {name} · 96% RTP · Payout {PENALTY_PAYOUT}x
        </p>
        <div className="relative grid h-52 w-full max-w-xs grid-cols-3 gap-1 overflow-hidden rounded-2xl border-2 border-primary/50 bg-gradient-to-b from-[#0d2a1c] to-[#07150f] p-2 shadow-neon">
          <div className="col-span-3 flex items-end justify-center pb-2 text-xs font-bold text-primary">
            ⚽ STADIUM GOAL
          </div>
          {corners.map((c, i) => (
            <button
              key={c}
              type="button"
              disabled={busy}
              onClick={() => shoot(i)}
              className={cn(
                "tap relative grid place-items-center rounded-xl border-2 border-white/15 text-sm font-black transition",
                corner === i && "border-gold bg-gold/20",
                keeper === i && corner !== null && "bg-destructive/30",
              )}
            >
              <span className="absolute top-1 text-[10px] text-muted-foreground">{c}</span>
              {keeper === i && corner !== null ? "🧤" : corner === i ? "⚽" : "🥅"}
            </button>
          ))}
          <div className="col-span-3 border-t-2 border-white/20 pt-1 text-center text-[10px] font-bold text-muted-foreground">
            ⚡ CROWD CHEER ⚡
          </div>
        </div>
        <Banner tone={note.includes("GOAL!") ? "win" : note.includes("Saved") ? "lose" : "info"}>
          {note}
        </Banner>
      </Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={busy} />
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Tap a corner above to shoot · 10 ETB minimum
        </p>
      </div>
    </>
  );
}

function Stones({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [stones, setStones] = useState<Set<number>>(new Set());
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [picks, setPicks] = useState(0);
  const [active, setActive] = useState(false);
  const [dead, setDead] = useState(false);
  const [note, setNote] = useState(
    "Reveal gold coins and avoid volcanic stones. Cash out anytime.",
  );

  const start = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    const s = new Set<number>();
    while (s.size < 5) s.add(Math.floor(Math.random() * 25));
    setStones(s);
    setRevealed(new Set());
    setPicks(0);
    setDead(false);
    setActive(true);
    setNote("Pick a tile. Gold coins boost your multiplier!");
  };

  const clickTile = (i: number) => {
    if (!active || dead || revealed.has(i)) return;
    const nextRevealed = new Set(revealed).add(i);
    setRevealed(nextRevealed);
    if (stones.has(i)) {
      setDead(true);
      setActive(false);
      sfx.boom();
      celebrate(0, "Volcanic stone — round over");
      setNote(`💥 Volcanic stone! Round lost after ${picks} pick(s).`);
      return;
    }
    const nextPicks = picks + 1;
    setPicks(nextPicks);
    sfx.clink();
    setNote(`🪙 Gold coin! Multiplier now ${stonesMultiplier(nextPicks)}x.`);
  };

  const cashout = () => {
    if (!active || picks < 1) return;
    const m = stonesMultiplier(picks);
    const amount = round2(stake * m);
    setActive(false);
    setNote(`Cashed out ${picks} pick(s) at ${m}x — won ${fmt(amount)} ETB`);
    celebrate(amount, `${name} @ ${m}x`, m >= 4);
  };

  const mult = picks > 0 ? stonesMultiplier(picks) : 1;
  return (
    <>
      <Stage>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          💎 {name} · 96% RTP
        </p>
        <div className="grid grid-cols-5 gap-1.5 rounded-2xl border border-gold/30 bg-[#0d1020] p-2 shadow-gold">
          {Array.from({ length: 25 }, (_, i) => {
            const open = revealed.has(i);
            const isStone = stones.has(i);
            return (
              <button
                key={i}
                type="button"
                aria-label={`Tile ${i + 1}`}
                disabled={!active || dead}
                onClick={() => clickTile(i)}
                className={cn(
                  "tap grid size-12 place-items-center rounded-lg border text-2xl transition-all duration-300",
                  open && isStone
                    ? "border-destructive/70 bg-destructive/25"
                    : open
                      ? "border-gold bg-gold/20 shadow-gold"
                      : "border-primary/25 bg-secondary hover:border-gold/60",
                )}
              >
                {open ? (isStone ? "🪨" : "🪙") : "•"}
              </button>
            );
          })}
        </div>
        <p className="text-lg font-black gold-text tabular-nums">
          {mult}x · {picks} picks
        </p>
        <Banner
          tone={
            note.includes("won")
              ? "win"
              : note.includes("lost") || note.includes("stone!")
                ? "lose"
                : "info"
          }
        >
          {note}
        </Banner>
      </Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={active} />
        {active ? (
          <Action
            label={picks > 0 ? `Cash Out ${fmt(round2(stake * mult))} ETB` : "Pick a tile to begin"}
            onClick={cashout}
            disabled={picks === 0}
            reset
          />
        ) : (
          <Action label={dead || revealed.size > 0 ? "New Round" : "Start Round"} onClick={start} />
        )}
      </div>
    </>
  );
}

function AxumWheel({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [busy, setBusy] = useState(false);
  const [rot, setRot] = useState(0);
  const [hit, setHit] = useState<number | null>(null);
  const [note, setNote] = useState("Spin the Axum Wheel. 12 glowing segments, 96% RTP.");

  const spin = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setHit(null);
    const idx = Math.floor(Math.random() * WHEEL_PAYOUTS.length);
    setHit(idx);
    setRot((r) => r + 360 * 4 + (360 / 12) * idx + 180);
    sfx.spin();
    setNote("Wheel spinning…");
    let ticks = 0;
    const timer = window.setInterval(() => {
      sfx.tick();
      ticks++;
      if (ticks > 12) window.clearInterval(timer);
    }, 120);
    window.setTimeout(() => {
      setBusy(false);
      const m = WHEEL_PAYOUTS[idx]!;
      const amount = round2(stake * m);
      if (m > 1) {
        celebrate(amount, `${name} ${m}x`, m >= 3);
        setNote(`Landed on ${m}x — won ${fmt(amount)} ETB 🎉`);
      } else {
        if (amount > 0) useApp.getState().credit(amount, "Game Win", `${name} ${m}x`);
        sfx.boom();
        setNote(`Landed on ${m}x — returned ${fmt(amount)} ETB`);
      }
    }, 1800);
  };

  const segments = WHEEL_PAYOUTS.map(
    (v, i) => `${i % 2 ? "#2a174c" : "#12162e"} ${(i * 360) / 12}deg ${((i + 1) * 360) / 12}deg`,
  ).join(", ");

  return (
    <Simple
      stake={stake}
      setStake={setStake}
      busy={busy}
      label={
        hit === null ? `Spin Wheel · ${round2(stake * WHEEL_PAYOUTS[10]!)}x max` : "Spin Again"
      }
      onPlay={spin}
    >
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        🎡 {name} · 96% RTP
      </p>
      <div className="relative grid size-64 place-items-center">
        <div
          className="absolute inset-0 rounded-full border-4 border-gold shadow-[0_0_35px_rgba(245,197,66,.55)] transition-transform duration-[1800ms] ease-out"
          style={{ background: `conic-gradient(${segments})`, transform: `rotate(${rot}deg)` }}
        />
        <div className="relative z-10 grid size-20 place-items-center rounded-full border-4 border-gold bg-background text-3xl">
          ☀️
        </div>
        <div className="absolute -top-1 z-20 text-2xl text-gold drop-shadow">▼</div>
      </div>
      <p className="text-sm font-black text-gold">
        Segments:{" "}
        {WHEEL_PAYOUTS.slice(0, 6)
          .map((v) => `${v}x`)
          .join(" · ")}
      </p>
      <Banner tone={note.includes("won") ? "win" : note.includes("returned") ? "lose" : "info"}>
        {note}
      </Banner>
    </Simple>
  );
}

function Plinko({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState<number | null>(null);
  const [bucket, setBucket] = useState<number | null>(null);
  const [note, setNote] = useState(
    "Drop a glowing ball through the pegs into the multiplier slots.",
  );

  const drop = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setBucket(null);
    const res = plinkoDrop(Math.random);
    setSlot(res.slot);
    setNote("Ball bouncing through the pegs…");
    sfx.whoosh();
    let bounces = 0;
    const timer = window.setInterval(() => {
      sfx.bounce();
      bounces++;
      if (bounces >= 9) window.clearInterval(timer);
    }, 110);
    window.setTimeout(() => {
      setBucket(res.bucket);
      setBusy(false);
      const amount = round2(stake * res.multiplier);
      if (res.multiplier >= 1) {
        celebrate(amount, `${name} ${res.multiplier}x`, res.multiplier >= 5);
        setNote(`Landed in ${res.multiplier}x — won ${fmt(amount)} ETB 🎉`);
      } else {
        sfx.boom();
        celebrate(0, `${name} landed at ${res.multiplier}x`);
        setNote(`Landed at ${res.multiplier}x — ${fmt(amount)} ETB returned`);
      }
    }, 1200);
  };

  return (
    <Simple
      stake={stake}
      setStake={setStake}
      busy={busy}
      label={busy ? "Dropping…" : "Drop Ball"}
      onPlay={drop}
    >
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        🔻 {name} · 96% RTP · 12 rows
      </p>
      <div className="relative w-full max-w-sm rounded-2xl border border-primary/30 bg-gradient-to-b from-[#10142b] to-[#0a0c18] p-3">
        <div className="grid grid-cols-13 gap-1 pb-3 text-center text-[10px]">
          {Array.from({ length: 9 }, (_, r) => (
            <div
              key={r}
              className="col-span-13 flex justify-center gap-4"
              style={{ paddingLeft: r * 6, paddingRight: r * 6 }}
            >
              {Array.from({ length: r + 3 }, (_, p) => (
                <span key={p} className="size-2 rounded-full bg-gold/70 shadow-[0_0_8px_gold]" />
              ))}
            </div>
          ))}
        </div>
        <div className="relative h-10">
          {busy && (
            <span
              className="absolute top-0 animate-bounce text-2xl"
              style={{ left: `${8 + (slot ?? 6) * 7.2}%` }}
            >
              ⚪
            </span>
          )}
        </div>
        <div className="grid grid-cols-13 gap-1">
          {PLINKO_PAYOUTS.map((v, i) => (
            <div
              key={i}
              className={cn(
                "rounded-md border px-0.5 py-2 text-center text-[9px] font-black",
                bucket === i
                  ? "border-gold bg-gold text-gold-foreground"
                  : "border-primary/25 bg-secondary text-primary",
              )}
            >
              {v}x
            </div>
          ))}
        </div>
      </div>
      <Banner tone={note.includes("won") ? "win" : note.includes("Landed at") ? "lose" : "info"}>
        {note}
      </Banner>
    </Simple>
  );
}

function Dice({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [pick, setPick] = useState<"high" | "low">("high");
  const [busy, setBusy] = useState(false);
  const [dice, setDice] = useState([6, 6]);
  const [note, setNote] = useState("Pick High (8–12) or Low (2–6). Rolling 7 loses. 3.46x payout.");

  const play = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setNote("Rolling dice…");
    let rolls = 0;
    const timer = window.setInterval(() => {
      setDice([rollDie(Math.random), rollDie(Math.random)]);
      sfx.tick();
      rolls++;
      if (rolls >= 8) {
        window.clearInterval(timer);
        const a = rollDie(Math.random);
        const b = rollDie(Math.random);
        setDice([a, b]);
        const total = a + b;
        const win = (pick === "high" && total >= 8) || (pick === "low" && total <= 6);
        setBusy(false);
        if (win) {
          const amount = round2(stake * DICE_PAYOUT);
          celebrate(amount, `${name} rolled ${total}`, true, "win");
          setNote(`${pick.toUpperCase()} won — rolled ${total}! Won ${fmt(amount)} ETB`);
        } else {
          sfx.boom();
          celebrate(0, `Rolled ${total} — ${total === 7 ? "seven out" : "missed"}`);
          setNote(`${total === 7 ? "Seven out!" : "Missed!"} Rolled ${total}.`);
        }
      }
    }, 90);
  };

  const faces = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  return (
    <Simple
      stake={stake}
      setStake={setStake}
      busy={busy}
      label={`Roll ${pick === "high" ? "High" : "Low"}`}
      onPlay={play}
    >
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        🎲 {name} · 96% RTP · Payout {DICE_PAYOUT}x
      </p>
      <div className="flex gap-3">
        {(["high", "low"] as const).map((v) => (
          <button
            key={v}
            type="button"
            disabled={busy}
            onClick={() => {
              setPick(v);
              sfx.click();
            }}
            className={cn(
              "tap h-11 rounded-xl border px-5 text-sm font-black",
              pick === v
                ? "border-gold bg-gold/15 text-gold"
                : "border-border bg-secondary text-muted-foreground",
            )}
          >
            {v === "high" ? "High 8–12" : "Low 2–6"}
          </button>
        ))}
      </div>
      <div
        className={cn(
          "flex gap-5 py-4 text-7xl drop-shadow-[0_0_16px_rgba(245,197,66,.5)]",
          busy && "animate-bounce",
        )}
      >
        <span>{faces[dice[0]! - 1]!}</span>
        <span>{faces[dice[1]! - 1]!}</span>
      </div>
      <p className="text-2xl font-black gold-text">{dice[0]! + dice[1]!}</p>
      <Banner
        tone={
          note.includes("won")
            ? "win"
            : note.includes("Missed") || note.includes("Seven")
              ? "lose"
              : "info"
        }
      >
        {note}
      </Banner>
    </Simple>
  );
}

function Tower({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [floor, setFloor] = useState(0);
  const [active, setActive] = useState(false);
  const [trap, setTrap] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [dead, setDead] = useState(false);
  const [note, setNote] = useState(
    "Climb the tower: pick one door per floor. Avoid the trap and cash out anytime.",
  );

  const start = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setFloor(0);
    setChosen(null);
    setDead(false);
    setActive(true);
    setTrap(Math.floor(Math.random() * 3));
    setNote("Floor 1 — choose a door!");
  };

  const choose = (door: number) => {
    if (!active) return;
    setChosen(door);
    if (door === trap) {
      setDead(true);
      setActive(false);
      sfx.boom();
      celebrate(0, "Tower trap hit!");
      setNote(`💥 Trap door on floor ${floor + 1}!`);
      return;
    }
    const next = floor + 1;
    setFloor(next);
    setTrap(Math.floor(Math.random() * 3));
    sfx.coin();
    setNote(`Safe! Floor ${next} cleared · multiplier ${towerMultiplier(next)}x`);
    if (next >= 8) {
      setActive(false);
      const amount = round2(stake * towerMultiplier(next));
      celebrate(amount, `${name} summit!`, true);
      setNote(`🏆 Tower summit reached — won ${fmt(amount)} ETB!`);
    }
    window.setTimeout(() => setChosen(null), 250);
  };

  const cashout = () => {
    if (!active || floor < 1) return;
    setActive(false);
    const m = towerMultiplier(floor);
    const amount = round2(stake * m);
    celebrate(amount, `${name} floor ${floor} @ ${m}x`, m >= 5);
    setNote(`Cashed out at floor ${floor} (${m}x) — won ${fmt(amount)} ETB`);
  };

  const mult = floor > 0 ? towerMultiplier(floor) : 1;
  return (
    <>
      <Stage>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          🏰 {name} · 96% RTP
        </p>
        <div className="flex w-full max-w-sm flex-col-reverse gap-1.5 rounded-2xl border border-gold/30 bg-[#0d1022] p-3">
          {Array.from({ length: 8 }, (_, f) => (
            <div
              key={f}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-2 py-1.5",
                f < floor
                  ? "border-primary/50 bg-primary/10"
                  : f === floor
                    ? "border-gold/60 bg-gold/5"
                    : "border-border/60 opacity-70",
              )}
            >
              <span className="w-10 text-[10px] font-black text-muted-foreground">
                {towerMultiplier(f + 1)}x
              </span>
              {[0, 1, 2].map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-label={`Floor ${f + 1} Door ${d + 1}`}
                  disabled={!active || f !== floor}
                  onClick={() => choose(d)}
                  className={cn(
                    "tap h-8 flex-1 rounded-lg border text-sm",
                    f < floor
                      ? "border-primary text-primary"
                      : f === floor && chosen === d
                        ? dead
                          ? "border-destructive bg-destructive/25"
                          : "border-gold bg-gold/25"
                        : "border-border bg-secondary",
                  )}
                >
                  {f < floor ? "✅" : f === floor && chosen === d ? (dead ? "💀" : "🚪") : "🚪"}
                </button>
              ))}
            </div>
          ))}
        </div>
        <p className="font-black gold-text">
          {mult}x · Floor {floor}
        </p>
        <Banner tone={note.includes("won") ? "win" : note.includes("Trap") ? "lose" : "info"}>
          {note}
        </Banner>
      </Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={active} />
        {active ? (
          <Action
            label={floor > 0 ? `Cash Out ${fmt(round2(stake * mult))} ETB` : "Choose a door above"}
            onClick={cashout}
            disabled={floor === 0}
            reset
          />
        ) : (
          <Action label={dead || floor > 0 ? "New Climb" : "Start Climb"} onClick={start} />
        )}
      </div>
    </>
  );
}

function CoinFlip({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [pick, setPick] = useState<"heads" | "tails">("heads");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"heads" | "tails" | null>(null);
  const [note, setNote] = useState("Call Heads or Tails. Shiny gold coin pays 1.92x.");

  const flip = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setResult(null);
    setNote("Gold coin spinning…");
    sfx.spin();
    window.setTimeout(() => {
      const out = Math.random() < 0.5 ? "heads" : "tails";
      setResult(out);
      setBusy(false);
      if (out === pick) {
        sfx.clink();
        const amount = round2(stake * COINFLIP_PAYOUT);
        celebrate(amount, `${name} ${out}`, true, "win");
        setNote(`${out.toUpperCase()}! Won ${fmt(amount)} ETB`);
      } else {
        sfx.boom();
        celebrate(0, `${name} landed ${out}`);
        setNote(`${out.toUpperCase()} — try again!`);
      }
    }, 1100);
  };

  return (
    <Simple
      stake={stake}
      setStake={setStake}
      busy={busy}
      label={`Flip · ${pick.toUpperCase()}`}
      onPlay={flip}
    >
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        🪙 {name} · 96% RTP · Payout {COINFLIP_PAYOUT}x
      </p>
      <div className="flex gap-3">
        {(["heads", "tails"] as const).map((v) => (
          <button
            key={v}
            type="button"
            disabled={busy}
            onClick={() => {
              setPick(v);
              sfx.click();
            }}
            className={cn(
              "tap rounded-xl border px-5 py-2 text-sm font-black uppercase",
              pick === v ? "border-gold bg-gold/15 text-gold" : "border-border bg-secondary",
            )}
          >
            {v === "heads" ? "👑 Heads" : "🦅 Tails"}
          </button>
        ))}
      </div>
      <div className={cn("gold-coin-3d my-4", busy && "coin-spin")}>
        {result === "tails" ? "🦅" : "👑"}
      </div>
      <Banner tone={note.includes("Won") ? "win" : note.includes("try again") ? "lose" : "info"}>
        {note}
      </Banner>
    </Simple>
  );
}

function Limbo({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [target, setTarget] = useState(2);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [note, setNote] = useState("Set a target multiplier and launch the rocket. 96% RTP.");

  const launch = () => {
    if (target < 1.01 || target > 100) return setNote("Target must be between 1.01x and 100x");
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setResult(null);
    setNote("Rocket launching…");
    sfx.whoosh();
    window.setTimeout(() => {
      const landed = limboTarget(Math.random());
      setResult(landed);
      setBusy(false);
      if (landed >= target) {
        const amount = round2(stake * target);
        celebrate(amount, `${name} ${target}x`, target >= 5);
        setNote(`🚀 Rocket hit ${landed.toFixed(2)}x — won ${fmt(amount)} ETB`);
      } else {
        sfx.boom();
        celebrate(0, `${name} crashed at ${landed.toFixed(2)}x`);
        setNote(`Rocket crashed at ${landed.toFixed(2)}x (needed ${target.toFixed(2)}x)`);
      }
    }, 900);
  };

  return (
    <Simple
      stake={stake}
      setStake={setStake}
      busy={busy}
      label={`Launch ${target.toFixed(2)}x`}
      onPlay={launch}
    >
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        🚀 {name} · 96% RTP
      </p>
      <div className="text-7xl drop-shadow-[0_0_20px_rgba(34,211,238,.7)]">
        {busy ? "🚀" : result !== null && result >= target ? "🌕" : "🛰️"}
      </div>
      <label className="w-full max-w-xs text-sm font-bold text-muted-foreground">
        Target multiplier
        <input
          aria-label="Target multiplier"
          type="number"
          step="0.01"
          min="1.01"
          max="100"
          value={target}
          disabled={busy}
          onChange={(e) => setTarget(clampStake(Number(e.target.value) || 1.01))}
          className="mt-1 h-12 w-full rounded-xl border border-gold/40 bg-surface text-center text-xl font-black text-gold outline-hidden"
        />
      </label>
      <div className="flex gap-2">
        {[1.5, 2, 5, 10].map((v) => (
          <button
            key={v}
            type="button"
            disabled={busy}
            onClick={() => {
              setTarget(v);
              sfx.click();
            }}
            className="tap rounded-lg border border-primary/40 bg-secondary px-3 py-2 text-xs font-black text-primary"
          >
            {v}x
          </button>
        ))}
      </div>
      {result !== null && (
        <p className="text-lg font-black tabular-nums gold-text">Landed: {result.toFixed(2)}x</p>
      )}
      <Banner tone={note.includes("won") ? "win" : note.includes("crashed") ? "lose" : "info"}>
        {note}
      </Banner>
    </Simple>
  );
}

function Keno({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [picks, setPicks] = useState<number[]>([]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(
    "Pick 4 numbers from 1–80, then draw 20 numbers for instant wins.",
  );

  const toggle = (n: number) => {
    if (busy) return;
    sfx.click();
    setPicks((p) =>
      p.includes(n) ? p.filter((x) => x !== n) : p.length < KENO_SPOTS ? [...p, n] : p,
    );
    setDrawn([]);
    setNote("Choose 4 numbers, then press Draw.");
  };

  const draw = () => {
    if (picks.length !== KENO_SPOTS) return setNote("Pick exactly 4 numbers first");
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    const res = kenoDraw(Math.random, picks);
    setDrawn(res.drawn);
    setNote("Drawing 20 glowing balls…");
    sfx.spin();
    window.setTimeout(() => {
      setBusy(false);
      const amount = round2(stake * res.multiplier);
      if (res.hits > 0) {
        celebrate(amount, `${name} ${res.hits} hit(s)`, res.hits >= 3);
        setNote(`${res.hits} hit(s)! Payout ${res.multiplier}x — won ${fmt(amount)} ETB`);
      } else {
        sfx.boom();
        celebrate(0, `${name} no hits`);
        setNote("No hits this draw. Pick a fresh set of numbers!");
      }
    }, 650);
  };

  return (
    <>
      <Stage>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          🔢 {name} · 96% RTP · {picks.length}/{KENO_SPOTS} picked
        </p>
        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: 80 }, (_, i) => i + 1).map((n) => {
            const picked = picks.includes(n);
            const hit = picked && drawn.includes(n);
            const isDrawn = drawn.includes(n);
            return (
              <button
                key={n}
                type="button"
                aria-label={`Number ${n}`}
                disabled={busy}
                onClick={() => toggle(n)}
                className={cn(
                  "tap grid size-7 place-items-center rounded-md border text-[10px] font-black",
                  hit
                    ? "border-gold bg-gold text-gold-foreground"
                    : picked
                      ? "border-primary bg-primary/25 text-primary"
                      : isDrawn
                        ? "border-gold/50 bg-gold/15 text-gold"
                        : "border-border bg-secondary text-muted-foreground",
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
        {drawn.length > 0 && (
          <p className="text-[11px] font-bold text-muted-foreground">
            Drawn: {drawn.sort((a, b) => a - b).join(", ")} · Payouts{" "}
            {KENO_PAYOUTS.slice(1).join("x / ")}x
          </p>
        )}
        <Banner tone={note.includes("won") ? "win" : note.includes("No hits") ? "lose" : "info"}>
          {note}
        </Banner>
      </Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={busy} />
        <Action
          label={busy ? "Drawing…" : "Draw 20 Numbers"}
          onClick={draw}
          disabled={busy || picks.length !== KENO_SPOTS}
        />
      </div>
    </>
  );
}

function Chest({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [outcomes, setOutcomes] = useState<number[]>([]);
  const [note, setNote] = useState("Choose a golden chest to reveal a hidden coin multiplier.");

  const open = (i: number) => {
    if (busy) return;
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setPicked(i);
    const values = Array.from({ length: 4 }, () => CHEST_PICK(Math.random)).map(
      (n) => CHEST_PAYOUTS[n]!,
    );
    setOutcomes(values);
    sfx.whoosh();
    setNote("Opening chest…");
    window.setTimeout(() => {
      setBusy(false);
      const m = values[i]!;
      const amount = round2(stake * m);
      if (m > 1) {
        celebrate(amount, `${name} ${m}x`, m >= 3);
        setNote(`Treasure! ${m}x multiplier — won ${fmt(amount)} ETB`);
      } else {
        sfx.boom();
        celebrate(0, `${name} empty chest`);
        setNote("Empty chest this time. Try another golden chest!");
      }
    }, 700);
  };

  return (
    <>
      <Stage>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          🧰 {name} · 96% RTP
        </p>
        <div className="grid w-full max-w-sm grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <button
              key={i}
              type="button"
              aria-label={`Chest ${i + 1}`}
              disabled={busy}
              onClick={() => open(i)}
              className={cn(
                "tap grid h-28 place-items-center rounded-2xl border-2 text-5xl transition-all",
                picked === i
                  ? "border-gold bg-gold/20 shadow-gold"
                  : "border-primary/35 bg-gradient-to-br from-[#1a1420] to-[#0b0d18]",
              )}
            >
              {picked === i && outcomes[i] !== undefined
                ? outcomes[i] > 1
                  ? `💰 ${outcomes[i]}x`
                  : "🕸️"
                : "🧰"}
            </button>
          ))}
        </div>
        <Banner tone={note.includes("won") ? "win" : note.includes("Empty") ? "lose" : "info"}>
          {note}
        </Banner>
      </Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={busy} />
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Tap a chest above to open it · Payouts up to {CHEST_PAYOUTS[3]}x
        </p>
      </div>
    </>
  );
}

function HiLo({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [card, setCard] = useState(() => drawCard(Math.random));
  const [next, setNext] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("Guess whether the next card is higher or lower. Ties lose.");

  const guess = (dir: "high" | "low") => {
    if (busy) return;
    if (cardValue(card) === 14 && dir === "high") return setNote("Ace is highest — choose Lower");
    if (cardValue(card) === 2 && dir === "low") return setNote("2 is lowest — choose Higher");
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setNext(null);
    setNote("Dealing the next card…");
    sfx.shuffle();
    window.setTimeout(() => {
      const n = drawCard(Math.random, [card]);
      setNext(n);
      setCard(n);
      setBusy(false);
      const v = cardValue(card);
      const nv = cardValue(n);
      const win = dir === "high" ? nv > v : nv < v;
      if (win) {
        const mult = hiLoPayout(card, dir);
        const amount = round2(stake * mult);
        celebrate(amount, `${name} ${dir} ${mult}x`, mult >= 4);
        setNote(
          `${cardLabel(card)} → ${cardLabel(n)} — ${dir.toUpperCase()} won ${fmt(amount)} ETB`,
        );
      } else {
        sfx.boom();
        celebrate(0, `${name} ${dir}`);
        setNote(`${cardLabel(card)} → ${cardLabel(n)} — ${nv === v ? "tie loses" : "missed"}`);
      }
      setCard(n);
    }, 650);
  };

  const highMult = hiLoPayout(card, "high");
  const lowMult = hiLoPayout(card, "low");
  return (
    <>
      <Stage>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          🃏 {name} · 96% RTP
        </p>
        <div className="flex items-center gap-4 py-4">
          <div className="grid h-36 w-24 place-items-center rounded-2xl border-2 border-gold bg-gradient-to-br from-white via-[#f8e9bf] to-[#d8b45a] text-3xl font-black text-black shadow-gold">
            {cardLabel(card)}
          </div>
          <div className="text-2xl text-primary">→</div>
          <div
            className={cn(
              "grid h-36 w-24 place-items-center rounded-2xl border-2 text-3xl font-black shadow-neon",
              next === null
                ? "border-primary/40 bg-secondary text-primary"
                : "border-gold bg-white text-black",
            )}
          >
            {next === null ? "?" : cardLabel(next)}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy || cardValue(card) === 14}
            onClick={() => guess("high")}
            className={cn(btnPrimary, "h-11 px-4 text-sm font-black disabled:opacity-40")}
          >
            ⬆ Higher {highMult > 0 ? `${highMult}x` : ""}
          </button>
          <button
            type="button"
            disabled={busy || cardValue(card) === 2}
            onClick={() => guess("low")}
            className={cn(btnGold, "h-11 px-4 text-sm font-black disabled:opacity-40")}
          >
            ⬇ Lower {lowMult > 0 ? `${lowMult}x` : ""}
          </button>
        </div>
        <Banner
          tone={
            note.includes("won")
              ? "win"
              : note.includes("missed") || note.includes("tie loses")
                ? "lose"
                : "info"
          }
        >
          {note}
        </Banner>
      </Stage>
      <div className="border-t border-border/60 p-3">
        <StakeControl stake={stake} setStake={setStake} disabled={busy} />
      </div>
    </>
  );
}

function Slots({
  name,
  stake,
  setStake,
}: GameProps & { stake: number; setStake: (n: number) => void }) {
  const [busy, setBusy] = useState(false);
  const [reels, setReels] = useState<string[]>(["7️⃣", "💎", "🔔"]);
  const [note, setNote] = useState(
    "Pull the Mega 777 neon slots. 3 reels, jackpot animation, 97% RTP.",
  );

  const spin = () => {
    const err = takeStake(stake, name);
    if (err) return setNote(err);
    setBusy(true);
    setNote("Spinning reels…");
    sfx.spin();
    let spins = 0;
    const timer = window.setInterval(() => {
      setReels([0, 1, 2].map(() => SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]!));
      sfx.tick();
      spins++;
      if (spins >= 12) {
        window.clearInterval(timer);
        const res = slotsSpin(Math.random);
        setReels([...res.symbols]);
        setBusy(false);
        const amount = round2(stake * res.multiplier);
        if (res.multiplier > 0) {
          const jackpot = res.reels[0] === 0 && res.reels[1] === 0 && res.reels[2] === 0;
          celebrate(
            amount,
            jackpot ? "777 JACKPOT!" : `${name} ${res.multiplier}x`,
            res.multiplier >= 8,
          );
          if (jackpot) voice("jackpot");
          setNote(
            `${jackpot ? "💰 777 JACKPOT!" : `${res.multiplier}x win!`} Won ${fmt(amount)} ETB`,
          );
        } else {
          sfx.boom();
          celebrate(0, "No matching symbols");
          setNote("No match — spin again!");
        }
      }
    }, 85);
  };

  return (
    <Simple
      stake={stake}
      setStake={setStake}
      busy={busy}
      label={busy ? "Spinning…" : "Spin Reels"}
      onPlay={spin}
    >
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        🎰 {name} · 97% RTP
      </p>
      <div className="w-full max-w-xs rounded-2xl border-2 border-gold bg-gradient-to-b from-[#241033] to-[#090b16] p-4 shadow-[0_0_35px_rgba(245,197,66,.45)]">
        <div className="mb-2 text-center text-xs font-black tracking-[0.3em] text-gold">
          MEGA 777
        </div>
        <div className="grid grid-cols-3 gap-2">
          {reels.map((sym, i) => (
            <div
              key={i}
              className={cn(
                "grid h-28 place-items-center rounded-xl border border-primary/40 bg-white/95 text-5xl shadow-inner",
                busy && "animate-pulse",
              )}
            >
              {sym}
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-lg bg-gold/15 py-1 text-center text-[10px] font-bold text-gold">
          🎉 JACKPOT ANIMATION 🎉
        </div>
      </div>
      <Banner
        tone={
          note.includes("Won") || note.includes("JACKPOT")
            ? "win"
            : note.includes("No match")
              ? "lose"
              : "info"
        }
      >
        {note}
      </Banner>
    </Simple>
  );
}

function CrashRouter({ id, name, emoji }: GameProps) {
  if (id === "buna") return <CrashGame name={name} emoji={emoji} variant="buna" />;
  return <CrashGame name={name} emoji={emoji} variant="jet" />;
}

export function Arcade(props: GameProps) {
  const [stake, setStakeRaw] = useState(10);
  const setStake = (n: number) => setStakeRaw(clampStake(n));
  const common = { ...props, stake, setStake };
  const body = useMemo(() => {
    switch (props.id) {
      case "buna":
      case "aviator":
        return <CrashRouter {...props} />;
      case "cup":
        return <Cups {...common} />;
      case "penalty":
        return <Penalty {...common} />;
      case "stones":
        return <Stones {...common} />;
      case "axum":
        return <AxumWheel {...common} />;
      case "plinko":
        return <Plinko {...common} />;
      case "dice":
        return <Dice {...common} />;
      case "tower":
        return <Tower {...common} />;
      case "coinflip":
        return <CoinFlip {...common} />;
      case "rocket":
        return <Limbo {...common} />;
      case "keno":
        return <Keno {...common} />;
      case "chest":
        return <Chest {...common} />;
      case "hilo":
        return <HiLo {...common} />;
      case "slots":
        return <Slots {...common} />;
      default:
        return null;
    }
  }, [props, common]);
  return (
    <GameShell title={`${props.emoji} ${props.name}`} controls={null as unknown as ReactNode}>
      {body}
    </GameShell>
  );
}
