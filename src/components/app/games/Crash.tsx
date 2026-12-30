import { useCallback, useEffect, useRef, useState } from "react";
import { fmt } from "@/lib/rules";
import { sfx } from "@/lib/sound";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { btnGold, btnPrimary } from "../ui";
import { GameShell, StakeControl } from "./common";
import { Feed } from "./Feed";

type Kind = "jebena" | "aviator" | "rocket" | "bajaj";
type Phase = "wait" | "fly" | "crash";
const RATE = 0.11; // multiplier = e^(RATE * seconds)
const TARGETS = [2, 3.5, 5];
const CRASH_TEXT: Record<Kind, string> = {
  jebena: "SPILLED!",
  aviator: "FLEW AWAY!",
  rocket: "POPPED!",
  bajaj: "STOPPED!",
};

function Scene({ kind, phase }: { kind: Kind; phase: Phase }) {
  const fly = phase === "fly";
  if (kind === "jebena")
    return (
      <div className="absolute inset-0 overflow-hidden bg-linear-to-b from-sky to-surface">
        <div className="absolute inset-x-0 bottom-0 h-[16%] bg-clay/60" />
        <div
          className="gpu absolute left-[8%] top-[18%] w-[46%] origin-[50%_66%] transition-transform duration-500"
          style={{
            transform:
              phase === "wait"
                ? "rotate(0deg)"
                : phase === "crash"
                  ? "rotate(80deg)"
                  : "rotate(calc(28deg + var(--p) * 30deg))",
          }}
        >
          <svg viewBox="0 0 120 140" className="w-full drop-shadow-2xl" aria-hidden>
            <ellipse cx="58" cy="130" rx="26" ry="6" className="fill-clay" />
            <path
              d="M28 74 Q2 58 30 38"
              className="stroke-clay"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
            />
            <path d="M88 84 Q112 66 110 36 l-8 1 Q102 58 82 72Z" className="fill-clay" />
            <circle cx="58" cy="94" r="35" className="fill-clay" />
            <path d="M50 64 48 22h20l-2 42Z" className="fill-clay" />
            <path d="M45 22h26l-5-9H50Z" className="fill-coffee" />
            <path
              d="M26 88 q32 14 64 0 M30 102 q28 12 56 0"
              className="stroke-gold"
              strokeWidth="2"
              fill="none"
              opacity=".8"
            />
            <path
              d="M34 80 l6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6"
              className="stroke-gold"
              strokeWidth="1.5"
              fill="none"
              opacity=".7"
            />
          </svg>
        </div>
        <div
          className={cn(
            "absolute bottom-[16%] left-[58%] top-[27%] w-1.5 origin-top rounded-full bg-coffee transition-transform duration-300",
            fly ? "scale-y-100" : "scale-y-0",
          )}
        />
        <div className="absolute bottom-[10%] left-[46%] w-[26%]">
          {fly &&
            [0, 1, 2].map((i) => (
              <span
                key={i}
                className="anim-steam absolute -top-6 block h-6 w-2 rounded-full bg-foreground/50 blur-[2px]"
                style={{ left: `${28 + i * 20}%`, animationDelay: `${i * 0.5}s` }}
              />
            ))}
          <div className="relative mx-auto h-16 w-full overflow-hidden rounded-b-[45%] border-2 border-gold bg-foreground">
            <div
              className="gpu absolute inset-x-0 bottom-0 h-full origin-bottom bg-coffee"
              style={{
                transform:
                  phase === "wait" ? "scaleY(0.08)" : "scaleY(calc(0.1 + var(--p) * 0.85))",
              }}
            />
            <div className="absolute inset-x-0 top-1/2 h-1.5 bg-primary/70" />
            <div className="absolute inset-x-0 top-[62%] h-1 bg-destructive/70" />
          </div>
          <div className="mx-auto h-1.5 w-[120%] -translate-x-[8%] rounded-full bg-gold" />
        </div>
        {phase === "crash" && <span className="absolute bottom-[12%] left-[62%] text-4xl">💦</span>}
      </div>
    );
  if (kind === "aviator")
    return (
      <div className="absolute inset-0 overflow-hidden bg-linear-to-b from-sky to-surface">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden
          style={{
            clipPath: "inset(0 calc(92% - var(--p) * 70%) 0 0)",
            opacity: phase === "wait" ? 0 : 1,
          }}
        >
          <path d="M8 90 Q43 90 78 30 L78 100 L8 100Z" className="fill-destructive/25" />
          <path
            d="M8 90 Q43 90 78 30"
            className="stroke-destructive"
            strokeWidth="1.2"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div
          className={cn(
            "gpu absolute inset-0",
            phase === "crash" && "transition-transform duration-700",
          )}
          style={{
            transform:
              phase === "crash"
                ? "translate3d(120%, -110%, 0)"
                : phase === "wait"
                  ? "none"
                  : "translate3d(calc(var(--p) * 70%), calc(var(--p) * var(--p) * -60%), 0)",
          }}
        >
          <span
            className={cn(
              "absolute bottom-[10%] left-[8%] block -translate-x-1/2 translate-y-1/2 text-6xl",
              fly && "anim-shake",
            )}
            style={{ rotate: "-12deg" }}
          >
            ✈️
          </span>
        </div>
      </div>
    );
  if (kind === "rocket")
    return (
      <div
        className={cn(
          "absolute inset-0 overflow-hidden bg-linear-to-b from-surface to-sky",
          fly && "anim-stars",
        )}
        style={{
          backgroundImage: "radial-gradient(var(--foreground) 1px, transparent 1.5px)",
          backgroundSize: "60px 80px",
        }}
      >
        <div
          className={cn(
            "gpu absolute inset-0",
            phase === "crash" && "opacity-0 transition-opacity duration-300",
          )}
          style={{
            transform: phase === "wait" ? "none" : "translate3d(0, calc(var(--p) * -48%), 0)",
          }}
        >
          <div
            className={cn(
              "absolute bottom-[14%] left-1/2 -translate-x-1/2 text-center",
              fly && "anim-shake",
            )}
          >
            <span className="block text-7xl" style={{ rotate: "-45deg" }}>
              🚀
            </span>
            {fly && <span className="anim-steam mt-2 block text-3xl">🫧</span>}
          </div>
        </div>
        {phase === "crash" && (
          <span className="absolute left-1/2 top-1/3 -translate-x-1/2 text-7xl">💥</span>
        )}
        <div className="absolute inset-x-0 bottom-0 h-[8%] bg-primary/20" />
      </div>
    );
  return (
    <div className="absolute inset-0 overflow-hidden bg-linear-to-b from-sky to-surface">
      <div className="absolute inset-x-0 bottom-[30%] flex items-end justify-around px-2 opacity-60">
        {[40, 70, 52, 86, 44, 64].map((h, i) => (
          <span key={i} className="block w-[12%] rounded-t bg-secondary" style={{ height: h }} />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-secondary">
        <div
          className={cn("absolute inset-x-0 top-1/2 h-1.5", fly && "anim-road")}
          style={{
            backgroundImage: "linear-gradient(90deg, var(--gold) 50%, transparent 50%)",
            backgroundSize: "80px 100%",
          }}
        />
      </div>
      <div
        className="gpu absolute inset-0"
        style={{ transform: phase === "wait" ? "none" : "translate3d(calc(var(--p) * 42%), 0, 0)" }}
      >
        <span
          className={cn("absolute bottom-[22%] left-[8%] block text-7xl", fly && "anim-shake")}
          style={{ transform: "scaleX(-1)" }}
        >
          🛺
        </span>
      </div>
      {phase === "crash" && <span className="absolute bottom-[24%] right-[6%] text-6xl">🚔</span>}
    </div>
  );
}

export function Crash({ kind, title }: { kind: Kind; title: string }) {
  const arena = useRef<HTMLDivElement>(null);
  const multEl = useRef<HTMLParagraphElement>(null);
  const cashEl = useRef<HTMLSpanElement>(null);
  const mRef = useRef(1);
  const betRef = useRef<{ stake: number; target: number | null } | null>(null);
  const [phase, setPhase] = useState<Phase>("wait");
  const [count, setCount] = useState(5);
  const [stake, setStake] = useState(50);
  const [target, setTarget] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [bet, setBet] = useState<{ stake: number; target: number | null } | null>(null);
  const [hist, setHist] = useState([1.84, 3.2, 1.07, 12.45, 2.31, 1.52, 5.6, 1.0, 2.07, 8.11]);
  const [last, setLast] = useState("");

  const cashOut = useCallback(
    (at: number) => {
      const b = betRef.current;
      if (!b) return;
      betRef.current = null;
      setBet(null);
      const win = Math.round(b.stake * at * 100) / 100;
      const s = useApp.getState();
      s.credit(win, "Game Win", `${title} @ ${at.toFixed(2)}x`);
      s.toast("win", `Cashed out @ ${at.toFixed(2)}x`, `+${fmt(win)} ETB`);
      sfx.coin();
      setLast(`You won ${fmt(win)} ETB @ ${at.toFixed(2)}x`);
    },
    [title],
  );

  useEffect(() => {
    let raf = 0;
    let timer: ReturnType<typeof setTimeout>;
    let alive = true;
    const wait = (n: number) => {
      if (!alive) return;
      setPhase("wait");
      setCount(n);
      mRef.current = 1;
      arena.current?.style.setProperty("--p", "0");
      if (multEl.current) multEl.current.textContent = "1.00x";
      if (n <= 0) return fly();
      timer = setTimeout(() => wait(n - 1), 1000);
    };
    const fly = () => {
      const crashAt =
        Math.random() < 0.03
          ? 1
          : Math.min(120, Math.max(1.01, Math.floor(97 / (1 - Math.random())) / 100));
      const t0 = performance.now();
      setPhase("fly");
      sfx.engineStart();
      const frame = (now: number) => {
        if (!alive) return;
        const m = Math.exp((RATE * (now - t0)) / 1000);
        const b = betRef.current;
        if (b?.target && b.target <= Math.min(m, crashAt)) cashOut(b.target);
        if (m >= crashAt) {
          mRef.current = crashAt;
          if (multEl.current) multEl.current.textContent = `${crashAt.toFixed(2)}x`;
          if (betRef.current) {
            betRef.current = null;
            setBet(null);
            setLast(`Crashed @ ${crashAt.toFixed(2)}x. Better luck next round.`);
          }
          setHist((h) => [crashAt, ...h].slice(0, 14));
          setPhase("crash");
          sfx.engineStop();
          sfx.crash();
          timer = setTimeout(() => wait(5), 2600);
          return;
        }
        mRef.current = m;
        sfx.engineSet(m);
        arena.current?.style.setProperty("--p", Math.min(1, Math.log(m) / Math.log(8)).toFixed(4));
        if (multEl.current) multEl.current.textContent = `${m.toFixed(2)}x`;
        if (cashEl.current && b) cashEl.current.textContent = fmt(b.stake * m);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    wait(5);
    return () => {
      alive = false;
      sfx.engineStop();
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [cashOut]);

  const place = () => {
    const s = useApp.getState();
    const err = s.spend(stake, "Game", title, true);
    if (err) return s.toast("error", err);
    sfx.click();
    const b = { stake, target };
    betRef.current = b;
    setBet(b);
    setLast("");
  };

  return (
    <GameShell
      title={title}
      controls={
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="shrink-0 text-muted-foreground">Auto Cash Out</span>
            <button
              type="button"
              aria-pressed={target === null}
              disabled={!!bet}
              onClick={() => {
                setTarget(null);
                setCustom("");
              }}
              className={cn(
                "tap h-9 rounded-md border px-2 font-bold",
                target === null ? "border-primary text-primary" : "bg-surface",
              )}
            >
              Off
            </button>
            {TARGETS.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={target === v}
                disabled={!!bet}
                onClick={() => {
                  setTarget(v);
                  setCustom("");
                }}
                className={cn(
                  "tap h-9 rounded-md border px-2 font-bold tabular-nums",
                  target === v ? "border-gold bg-gold/15 text-gold" : "bg-surface",
                )}
              >
                {v.toFixed(2)}x
              </button>
            ))}
            <input
              aria-label="Custom target multiplier"
              inputMode="decimal"
              placeholder="x.xx"
              disabled={!!bet}
              value={custom}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d.]/g, "");
                setCustom(v);
                const n = Number(v);
                setTarget(n >= 1.01 ? Math.min(100, n) : null);
              }}
              className="h-9 w-14 min-w-0 flex-1 rounded-md border bg-surface px-2 text-center text-sm outline-hidden focus:border-primary"
            />
          </div>
          <StakeControl stake={stake} setStake={setStake} disabled={!!bet} />
          {bet && phase === "fly" ? (
            <button
              type="button"
              onClick={() => cashOut(Math.floor(mRef.current * 100) / 100)}
              className={btnGold + " h-14 w-full text-base"}
            >
              CASH OUT{" "}
              <span ref={cashEl} className="tabular-nums">
                {fmt(bet.stake)}
              </span>{" "}
              ETB
            </button>
          ) : bet ? (
            <button type="button" disabled className={btnPrimary + " h-14 w-full text-base"}>
              Bet placed · {bet.stake} ETB{bet.target ? ` · auto ${bet.target.toFixed(2)}x` : ""}
            </button>
          ) : (
            <button
              type="button"
              disabled={phase !== "wait"}
              onClick={place}
              className={btnPrimary + " h-14 w-full text-base"}
            >
              {phase === "wait" ? `BET ${stake} ETB` : "Wait for next round"}
            </button>
          )}
        </div>
      }
    >
      <div
        className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto px-3 py-2"
        aria-label="Recent rounds"
      >
        {hist.map((h, i) => (
          <span
            key={i}
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums",
              h >= 5
                ? "bg-gold/20 text-gold"
                : h >= 2
                  ? "bg-primary/15 text-primary"
                  : "bg-secondary text-muted-foreground",
            )}
          >
            {h.toFixed(2)}x
          </span>
        ))}
      </div>
      <div
        ref={arena}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={{ ["--p" as string]: 0 }}
      >
        <Scene kind={kind} phase={phase} />
        <div className="pointer-events-none absolute inset-x-0 top-3 text-center">
          <p
            ref={multEl}
            data-testid="multiplier"
            className={cn(
              "text-6xl font-black tabular-nums drop-shadow-lg",
              phase === "crash"
                ? "text-destructive"
                : phase === "fly"
                  ? "neon-text"
                  : "text-muted-foreground",
            )}
          >
            1.00x
          </p>
          {phase === "crash" && (
            <p className="text-lg font-black text-destructive">{CRASH_TEXT[kind]}</p>
          )}
          {phase === "wait" && (
            <p className="mt-1 text-sm font-bold">
              Next round in <span className="text-2xl text-gold tabular-nums">{count}</span>s ·
              place your bet
            </p>
          )}
          {last && (
            <p
              role="status"
              className="mx-auto mt-1 w-fit rounded-full bg-surface/85 px-3 py-1 text-xs font-bold"
            >
              {last}
            </p>
          )}
        </div>
      </div>
      <Feed mRef={mRef} phase={phase} />
    </GameShell>
  );
}
