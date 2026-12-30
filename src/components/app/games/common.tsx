import { Minus, Plus } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { BackButton, BalanceChip, SoundToggle } from "../ui";
import { sfx, unlockSound, voice } from "@/lib/sound";
import { GAME_MAX, GAME_MIN, clampStake, fmt } from "@/lib/rules";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export function GameShell({
  title,
  children,
  controls,
}: {
  title: string;
  children: ReactNode;
  controls: ReactNode;
}) {
  useEffect(() => {
    const unlock = () => void unlockSound();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 mx-auto flex h-dvh max-w-md flex-col game-arena-bg"
      data-testid="game-arena"
    >
      <header className="flex items-center gap-2 border-b border-primary/25 bg-background/90 px-3 py-2 backdrop-blur-md">
        <BackButton />
        <h1 className="min-w-0 flex-1 truncate text-base font-black gold-text">{title}</h1>
        <SoundToggle />
        <BalanceChip />
      </header>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      <div className="safe-b border-t border-gold/25 bg-background/95 p-3">{controls}</div>
    </div>
  );
}

const CHIPS = [10, 50, 100, 500];
const STEP = 10;

export function StakeControl({
  stake,
  setStake,
  disabled,
}: {
  stake: number;
  setStake: (n: number) => void;
  disabled?: boolean;
}) {
  const btn =
    "tap grid size-12 shrink-0 place-items-center rounded-xl border border-gold/40 bg-secondary text-gold shadow active:scale-95 disabled:opacity-40";
  const nudge = (dir: 1 | -1) => {
    sfx.click();
    setStake(clampStake(stake + dir * STEP));
  };
  return (
    <div data-testid="stake-control">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Decrease stake"
          disabled={disabled || stake <= GAME_MIN}
          onClick={() => nudge(-1)}
          className={btn}
        >
          <Minus className="size-5" />
        </button>
        <label className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1 rounded-xl border border-primary/40 bg-surface font-black tabular-nums shadow-neon">
          <span className="sr-only">Stake in ETB</span>
          <input
            aria-label="Stake in ETB"
            inputMode="numeric"
            disabled={disabled}
            value={stake}
            onChange={(e) =>
              setStake(Math.min(GAME_MAX, Number(e.target.value.replace(/\D/g, "")) || 0))
            }
            onBlur={() => setStake(clampStake(stake))}
            className="w-20 bg-transparent text-right text-lg outline-hidden"
          />
          <span className="text-sm text-primary">ETB</span>
        </label>
        <button
          type="button"
          aria-label="Increase stake"
          disabled={disabled || stake >= GAME_MAX}
          onClick={() => nudge(1)}
          className={btn}
        >
          <Plus className="size-5" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1.5">
        {CHIPS.map((v) => (
          <button
            key={v}
            type="button"
            disabled={disabled}
            onClick={() => {
              sfx.click();
              setStake(v);
            }}
            className={cn(
              "tap h-9 rounded-lg border bg-surface text-xs font-black disabled:opacity-40",
              stake === v ? "border-primary text-primary shadow-neon" : "border-border",
            )}
          >
            {v}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            sfx.click();
            const max = Math.min(
              GAME_MAX,
              Math.max(GAME_MIN, Math.floor(useApp.getState().balance)),
            );
            setStake(clampStake(max));
          }}
          className="tap h-9 rounded-lg border border-gold/60 bg-gold/10 text-xs font-black text-gold disabled:opacity-40"
        >
          MAX
        </button>
      </div>
      <p className="mt-1 text-center text-[11px] text-muted-foreground">
        Min {GAME_MIN} ETB · -/+ {STEP} ETB · Max {fmt(GAME_MAX)} ETB
      </p>
    </div>
  );
}

/** Takes stake, rejecting below-10 or insufficient balance. */
export function takeStake(stake: number, note: string) {
  const s = useApp.getState();
  if (!s.user) {
    s.setUi({ login: true });
    return "Log in to play";
  }
  if (!Number.isFinite(stake) || stake < GAME_MIN) return `Minimum stake is ${GAME_MIN} ETB`;
  return s.spend(stake, "Game", note);
}

export function celebrate(amount: number, note: string, big = false, word = "win") {
  const s = useApp.getState();
  if (amount > 0) s.credit(amount, "Game Win", note);
  if (big || amount >= 500) {
    sfx.jackpot();
    voice("jackpot");
  } else {
    sfx.win();
    voice(word);
  }
  if (amount > 0)
    s.toast("win", big ? "JACKPOT! 🎉" : "You won! 🎉", `${fmt(amount)} ETB · ${note}`);
  else s.toast("info", "No win this round", note);
  if (amount > 0 && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("appjet:win", { detail: { big: big || amount >= 500 } }));
  }
}
