import { useEffect, useRef, useState } from "react";
import { fmt } from "@/lib/rules";
import { sfx } from "@/lib/sound";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";
import { btnPrimary } from "../ui";
import { GameShell, StakeControl } from "./common";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const win = (amount: number, note: string) => {
  const s = useApp.getState();
  s.credit(amount, "Game Win", note);
  s.toast("win", "You won! 🎉", `+${fmt(amount)} ETB`);
  sfx.win();
};

// ---------- 3 Sini & Berbere ----------
export function Cups({ title }: { title: string }) {
  const [stake, setStake] = useState(50);
  const [mult, setMult] = useState<2 | 3>(2);
  const [pos, setPos] = useState([0, 1, 2]); // pos[cup] = slot
  const [berbere, setBerbere] = useState(1);
  const [phase, setPhase] = useState<"idle" | "show" | "shuffle" | "pick" | "done">("idle");
  const [picked, setPicked] = useState<number | null>(null);
  const [msg, setMsg] = useState("Find the berbere 🌶️ under the right sini.");
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const speed = mult === 2 ? 430 : 230;

  const start = async () => {
    const s = useApp.getState();
    const err = s.spend(stake, "Game", title, true);
    if (err) return s.toast("error", err);
    sfx.click();
    const b = Math.floor(Math.random() * 3);
    setBerbere(b);
    setPicked(null);
    setPos([0, 1, 2]);
    setPhase("show");
    setMsg("Watch the berbere…");
    await sleep(1300);
    if (!alive.current) return;
    setPhase("shuffle");
    setMsg("Shuffling…");
    let p = [0, 1, 2];
    for (let i = 0; i < (mult === 2 ? 7 : 12); i++) {
      await sleep(speed + 40);
      if (!alive.current) return;
      const a = Math.floor(Math.random() * 3);
      const c = (a + 1 + Math.floor(Math.random() * 2)) % 3;
      p = p.map((x) => (x === p[a] ? p[c]! : x === p[c] ? p[a]! : x));
      setPos(p);
    }
    await sleep(speed);
    if (!alive.current) return;
    setPhase("pick");
    setMsg("Pick a sini!");
  };
  const pick = (cup: number) => {
    if (phase !== "pick") return;
    setPicked(cup);
    setPhase("done");
    if (cup === berbere) {
      win(stake * mult, `${title} x${mult}`);
      setMsg(`🌶️ Correct! You won ${fmt(stake * mult)} ETB`);
    } else setMsg("Empty sini. Try again!");
  };
  const lifted = (cup: number) =>
    (phase === "show" && cup === berbere) ||
    (phase === "done" && (cup === picked || cup === berbere));
  return (
    <GameShell
      title={title}
      controls={
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {([2, 3] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mult === m}
                disabled={phase !== "idle" && phase !== "done"}
                onClick={() => setMult(m)}
                className={cn(
                  "tap h-11 rounded-lg border text-sm font-bold",
                  mult === m ? "border-gold bg-gold/15 text-gold" : "bg-surface",
                )}
              >
                {m === 2 ? "Double x2 · slow" : "Triple x3 · fast"}
              </button>
            ))}
          </div>
          <StakeControl
            stake={stake}
            setStake={setStake}
            disabled={phase !== "idle" && phase !== "done"}
          />
          <button
            type="button"
            disabled={phase !== "idle" && phase !== "done"}
            onClick={() => void start()}
            className={btnPrimary + " h-14 w-full text-base"}
          >
            {phase === "done" ? "Play again" : "Shuffle"} · {stake} ETB
          </button>
        </div>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-8 bg-linear-to-b from-sky to-surface px-6">
        <p role="status" className="text-center text-lg font-bold">
          {msg}
        </p>
        <div className="relative h-40 w-full max-w-xs">
          {[0, 1, 2].map((cup) => (
            <button
              key={cup}
              type="button"
              aria-label={`Sini ${cup + 1}`}
              disabled={phase !== "pick"}
              onClick={() => pick(cup)}
              className="gpu absolute left-0 top-0 h-full w-1/3 ease-in-out"
              style={{
                transform: `translate3d(${(pos[cup] ?? 0) * 100}%,0,0)`,
                transition: `transform ${speed}ms ease-in-out`,
              }}
            >
              {cup === berbere && (
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-4xl">🌶️</span>
              )}
              <span
                className="gpu absolute inset-x-2 bottom-0 block h-24 bg-foreground transition-transform duration-300"
                style={{
                  clipPath: "polygon(16% 0, 84% 0, 100% 100%, 0 100%)",
                  transform: lifted(cup) ? "translate3d(0,-62px,0)" : "none",
                }}
              >
                <span className="absolute inset-x-0 top-[38%] block h-2 bg-primary" />
                <span className="absolute inset-x-0 top-[52%] block h-2 bg-gold" />
                <span className="absolute inset-x-0 top-[66%] block h-2 bg-destructive" />
              </span>
            </button>
          ))}
        </div>
        <div className="h-3 w-full max-w-xs rounded-full bg-clay" />
      </div>
    </GameShell>
  );
}

// ---------- Royal Bingo ----------
const newCard = () =>
  [0, 1, 2, 3, 4].map((c) => {
    const pool = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1).sort(
      () => Math.random() - 0.5,
    );
    return pool.slice(0, 5);
  });
const LINES: number[][] = [
  ...[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => c * 5 + r)),
  ...[0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => c * 5 + r)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];
export function Bingo({ title }: { title: string }) {
  const [stake, setStake] = useState(50);
  const [cols, setCols] = useState<number[][] | null>(null);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState("Buy a card. A line pays 3x, a full house pays 50x.");
  const st = useRef({ line: false, stake: 50 });
  const flat = cols ? cols.flat() : [];
  const hit = (i: number) => i === 12 || drawn.includes(flat[i] ?? -1);

  useEffect(() => {
    if (!running || !cols) return;
    const bag = Array.from({ length: 75 }, (_, i) => i + 1)
      .sort(() => Math.random() - 0.5)
      .slice(0, 42);
    const cells = cols.flat();
    const got: number[] = [];
    const id = setInterval(() => {
      const n = bag.shift();
      if (n === undefined) {
        clearInterval(id);
        setRunning(false);
        setMsg((m) => (st.current.line ? m : "No line this time. Try another card!"));
        return;
      }
      got.push(n);
      setDrawn([...got]);
      const marked = (i: number) => i === 12 || got.includes(cells[i] ?? -1);
      if (cells.every((_, i) => marked(i))) {
        clearInterval(id);
        setRunning(false);
        win(st.current.stake * 50, `${title} full house`);
        setMsg(`👑 FULL HOUSE! +${fmt(st.current.stake * 50)} ETB`);
      } else if (!st.current.line && LINES.some((l) => l.every(marked))) {
        st.current.line = true;
        win(st.current.stake * 3, `${title} line`);
        setMsg(`LINE! +${fmt(st.current.stake * 3)} ETB · keep going for full house`);
      }
    }, 1100);
    return () => clearInterval(id);
  }, [running, cols, title]);

  const buy = () => {
    const s = useApp.getState();
    const err = s.spend(stake, "Game", title, true);
    if (err) return s.toast("error", err);
    sfx.click();
    st.current = { line: false, stake };
    setCols(newCard());
    setDrawn([]);
    setMsg("Drawing balls… your card is daubed automatically.");
    setRunning(true);
  };
  const lastBall = drawn[drawn.length - 1];
  return (
    <GameShell
      title={title}
      controls={
        <div className="space-y-2">
          <StakeControl stake={stake} setStake={setStake} disabled={running} />
          <button
            type="button"
            disabled={running}
            onClick={buy}
            className={btnPrimary + " h-14 w-full text-base"}
          >
            {running ? `Drawing… ${drawn.length}/42` : `Buy card · ${stake} ETB`}
          </button>
        </div>
      }
    >
      <div className="flex flex-1 flex-col items-center gap-3 overflow-y-auto bg-linear-to-b from-sky to-surface p-4">
        <div className="flex items-center gap-3">
          <span
            key={lastBall}
            className="anim-drop grid size-16 place-items-center rounded-full bg-gold-grad text-2xl font-black text-gold-foreground shadow-gold"
            data-testid="bingo-ball"
          >
            {lastBall ?? "?"}
          </span>
          <div className="no-scrollbar flex max-w-52 gap-1 overflow-x-auto">
            {drawn
              .slice(0, -1)
              .reverse()
              .slice(0, 8)
              .map((n) => (
                <span
                  key={n}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold"
                >
                  {n}
                </span>
              ))}
          </div>
        </div>
        <p role="status" className="text-center text-sm font-bold">
          {msg}
        </p>
        <div className="w-full max-w-xs rounded-xl border-2 border-gold bg-card p-2">
          <div className="grid grid-cols-5 gap-1 text-center text-lg font-black text-gold">
            {"BINGO".split("").map((l) => (
              <span key={l}>{l}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-flow-col grid-cols-5 grid-rows-5 gap-1">
            {Array.from({ length: 25 }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "grid aspect-square place-items-center rounded-md text-sm font-bold tabular-nums transition-colors",
                  cols && hit(i) ? "bg-primary text-primary-foreground" : "bg-surface",
                )}
              >
                {i === 12 ? "★" : cols ? flat[i] : "–"}
              </span>
            ))}
          </div>
        </div>
      </div>
    </GameShell>
  );
}

// ---------- Habesha 777 ----------
const SYM = ["☕", "🌶️", "7️⃣", "💎", "🍋", "⭐"];
const PAY: Record<string, number> = { "7️⃣": 50, "💎": 25 };
export function Slots({ title }: { title: string }) {
  const [stake, setStake] = useState(20);
  const [reels, setReels] = useState(["7️⃣", "7️⃣", "7️⃣"]);
  const [spinning, setSpinning] = useState(false);
  const [msg, setMsg] = useState("3 of a kind pays 10x-50x. 2 of a kind returns your stake.");
  const freeSpins = useApp((s) => s.freeSpins);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    [],
  );
  const spin = async () => {
    const s = useApp.getState();
    const free = s.freeSpins > 0;
    if (free) {
      if (!s.user) return s.setUi({ login: true });
      useApp.setState({ freeSpins: s.freeSpins - 1 });
    } else {
      const err = s.spend(stake, "Game", title, true);
      if (err) return s.toast("error", err);
      sfx.click();
    }
    setSpinning(true);
    setMsg(free ? "Free spin!" : "Spinning…");
    const final = [0, 1, 2].map(() => SYM[Math.floor(Math.random() * SYM.length)] ?? "☕");
    for (let k = 0; k < 16; k++) {
      await sleep(80);
      if (!alive.current) return;
      setReels((r) =>
        r.map((x, i) => (k >= 6 + i * 5 ? final[i]! : SYM[(SYM.indexOf(x) + 1 + i) % SYM.length]!)),
      );
    }
    setReels(final);
    setSpinning(false);
    const base = free ? 20 : stake;
    const [a, b, c] = final;
    if (a === b && b === c) {
      const x = PAY[a ?? ""] ?? 10;
      win(base * x, `${title} x${x}`);
      setMsg(`JACKPOT x${x}! +${fmt(base * x)} ETB`);
    } else if (a === b || b === c || a === c) {
      useApp.getState().credit(base, "Game Win", `${title} x1`);
      setMsg(`Pair! ${fmt(base)} ETB returned`);
    } else setMsg("No win. Spin again!");
  };
  return (
    <GameShell
      title={title}
      controls={
        <div className="space-y-2">
          <StakeControl stake={stake} setStake={setStake} disabled={spinning} />
          <button
            type="button"
            disabled={spinning}
            onClick={() => void spin()}
            className={btnPrimary + " h-14 w-full text-base"}
          >
            {freeSpins > 0 ? `FREE SPIN (${freeSpins} left)` : `SPIN · ${stake} ETB`}
          </button>
        </div>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-linear-to-b from-sky to-surface p-6">
        <div className="grid w-full max-w-xs grid-cols-3 gap-2 rounded-2xl border-4 border-gold bg-card p-3 shadow-gold">
          {reels.map((r, i) => (
            <span
              key={i}
              className={cn(
                "grid aspect-[3/4] place-items-center rounded-lg bg-surface text-6xl",
                spinning && "blur-[1px]",
              )}
            >
              {r}
            </span>
          ))}
        </div>
        <p role="status" className="text-center text-base font-bold">
          {msg}
        </p>
      </div>
    </GameShell>
  );
}
