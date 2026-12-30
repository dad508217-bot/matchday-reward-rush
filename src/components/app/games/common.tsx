import { Minus, Plus } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { BackButton, BalanceChip, SoundToggle } from "../ui";
import { unlockSound } from "@/lib/sound";
import { GAME_MAX, GAME_MIN, clampStake } from "@/lib/rules";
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
      className="fixed inset-0 z-50 mx-auto flex h-dvh max-w-md flex-col bg-surface"
      data-testid="game-arena"
    >
      <header className="flex items-center gap-2 border-b bg-background px-3 py-2">
        <BackButton />
        <h1 className="min-w-0 flex-1 truncate text-base font-black">{title}</h1>
        <SoundToggle />
        <BalanceChip />
      </header>
      <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
      <div className="safe-b border-t bg-background p-3">{controls}</div>
    </div>
  );
}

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
    "tap grid size-12 shrink-0 place-items-center rounded-lg border bg-secondary disabled:opacity-40";
  return (
    <div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Decrease stake"
          disabled={disabled || stake <= GAME_MIN}
          onClick={() => setStake(clampStake(stake - (stake > 100 ? 50 : 10)))}
          className={btn}
        >
          <Minus className="size-5" />
        </button>
        <label className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1 rounded-lg border bg-surface font-black tabular-nums">
          <span className="sr-only">Stake in ETB</span>
          <input
            inputMode="numeric"
            disabled={disabled}
            value={stake}
            onChange={(e) =>
              setStake(Math.min(GAME_MAX, Number(e.target.value.replace(/\D/g, "")) || 0))
            }
            onBlur={() => setStake(clampStake(stake))}
            className="w-20 bg-transparent text-right text-lg outline-hidden"
          />
          <span className="text-sm text-muted-foreground">ETB</span>
        </label>
        <button
          type="button"
          aria-label="Increase stake"
          disabled={disabled || stake >= GAME_MAX}
          onClick={() => setStake(clampStake(stake + (stake >= 100 ? 50 : 10)))}
          className={btn}
        >
          <Plus className="size-5" />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {[10, 50, 100, 500].map((v) => (
          <button
            key={v}
            type="button"
            disabled={disabled}
            onClick={() => setStake(v)}
            className={cn(
              "tap h-9 rounded-md border bg-surface text-xs font-bold disabled:opacity-40",
              stake === v && "border-primary text-primary",
            )}
          >
            {v}
          </button>
        ))}
      </div>
      <p className="mt-1 text-center text-[11px] text-muted-foreground">
        Min {GAME_MIN} ETB · Max {GAME_MAX.toLocaleString("en-US")} ETB per round
      </p>
    </div>
  );
}
