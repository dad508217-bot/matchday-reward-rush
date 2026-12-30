import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Star, Volume2, VolumeX, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { BADGES } from "@/lib/badges";
import { hash, team } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { fmt, toFraction } from "@/lib/rules";
import { placeOnlineBet } from "@/lib/online";
import { setSound } from "@/lib/sound";
import { useApp, type Sel } from "@/lib/store";
import { cn } from "@/lib/utils";

export function useBack() {
  const router = useRouter();
  const can = useCanGoBack();
  return () => (can ? router.history.back() : void router.navigate({ to: "/" }));
}

export function BackButton({ onClick, className }: { onClick?: () => void; className?: string }) {
  const back = useBack();
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick ?? back}
      className={cn(
        "tap inline-flex h-11 items-center gap-1.5 rounded-full border bg-secondary px-4 text-sm font-bold text-foreground",
        className,
      )}
    >
      <ArrowLeft className="size-4" /> {t("Back")}
    </button>
  );
}

export function BalanceChip() {
  const balance = useApp((s) => s.balance);
  return (
    <Link
      to="/wallet"
      className="tap inline-flex h-10 items-center gap-1.5 rounded-lg border bg-secondary px-3 text-sm font-bold tabular-nums"
    >
      <Wallet className="size-4 text-primary" /> {fmt(balance)}{" "}
      <span className="text-muted-foreground">ETB</span>
    </Link>
  );
}

export function SoundToggle({ className }: { className?: string }) {
  const on = useApp((s) => s.sound);
  return (
    <button
      type="button"
      onClick={() => setSound(!on)}
      aria-pressed={on}
      aria-label={on ? "Mute sound" : "Unmute sound"}
      className={cn(
        "tap grid size-10 shrink-0 place-items-center rounded-full border bg-secondary",
        className,
      )}
    >
      {on ? (
        <Volume2 className="size-5 text-primary" />
      ) : (
        <VolumeX className="size-5 text-muted-foreground" />
      )}
    </button>
  );
}

export function BackBar({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur-md">
      <BackButton />
      <h1 className="min-w-0 flex-1 truncate text-base font-bold">{title}</h1>
      <BalanceChip />
    </header>
  );
}

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh pb-32">
      <BackBar title={title} />
      <main className="anim-page space-y-4 p-4">{children}</main>
    </div>
  );
}

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};
const SHIELD = "M20 2 36 7v13c0 9-7 15-16 18C11 35 4 29 4 20V7z";

/** Real club badge when one is known and loads; otherwise a crest drawn from the club's two colours. */
export function Crest({
  id,
  size = 36,
  link = true,
}: {
  id: string;
  size?: number;
  link?: boolean;
}) {
  const t = team(id);
  const badge = BADGES[id];
  const [failed, setFailed] = useState(false);
  const kind = (id.charCodeAt(0) + id.charCodeAt(id.length - 1)) % 4;
  const clip = `crest-${hash(id)}`;
  const light = lum(t.c1) > 0.6;
  const visual =
    badge && !failed ? (
      <img
        src={`${badge}/small`}
        alt={`${t.name} logo`}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className="shrink-0 object-contain drop-shadow"
      />
    ) : (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        role="img"
        aria-label={`${t.name} crest`}
        className="shrink-0 drop-shadow"
      >
        <defs>
          <clipPath id={clip}>
            <path d={SHIELD} />
          </clipPath>
        </defs>
        <path d={SHIELD} fill={t.c1} />
        <g clipPath={`url(#${clip})`}>
          {kind === 0 && <path d="M10 0h5v40h-5zM25 0h5v40h-5z" fill={t.c2} opacity=".8" />}
          {kind === 1 && <path d="M0 25h40v6H0z" fill={t.c2} opacity=".9" />}
          {kind === 2 && <path d="M-4 31 31-4l6 6L2 37z" fill={t.c2} opacity=".8" />}
          {kind === 3 && <path d="M20 0h20v40H20z" fill={t.c2} opacity=".85" />}
          <path d="M0 0h40v12H0z" fill="#fff" opacity=".14" />
        </g>
        <path d={SHIELD} fill="none" stroke={t.c2} strokeWidth="2.5" />
        <path d={SHIELD} fill="none" stroke="#000" strokeOpacity=".4" strokeWidth=".7" />
        <text
          x="20"
          y="21.5"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="900"
          fill={light ? "#111" : "#fff"}
          stroke={light ? "#fff" : "#000"}
          strokeWidth="2.4"
          strokeOpacity=".6"
          paintOrder="stroke"
          fontFamily="Roboto, sans-serif"
        >
          {t.short}
        </text>
      </svg>
    );
  if (!link) return visual;
  return (
    <Link
      to="/club/$id"
      params={{ id }}
      aria-label={`${t.name} club history`}
      className="tap shrink-0 rounded-full p-1 -m-1"
    >
      {visual}
    </Link>
  );
}

export function useFo() {
  const f = useApp((s) => s.oddsFmt);
  return (o: number) => (f === "frac" ? toFraction(o) : o.toFixed(2));
}

export function Odd({
  sel,
  short,
  disabled,
  was,
}: {
  sel: Sel;
  short: string;
  disabled?: boolean;
  was?: number;
}) {
  const on = useApp((s) => s.slip.some((x) => x.key === sel.key));
  const [placing, setPlacing] = useState(false);
  const fo = useFo();
  const click = async () => {
    const s = useApp.getState();
    if (s.quickOn && s.live[sel.matchId]) {
      setPlacing(true);
      const result = await placeOnlineBet({ stake: s.quickAmt, sels: [sel], kind: "sport" });
      setPlacing(false);
      if (result.error) s.toast("error", result.error);
      else
        s.toast(
          "info",
          "Quick Bet placed",
          `${result.ticket ? `#${result.ticket.id} · ` : ""}${s.quickAmt} ETB · ${sel.label} @ ${sel.odd.toFixed(2)}`,
        );
      return;
    }
    s.toggleSel(sel);
  };
  return (
    <button
      type="button"
      disabled={disabled || placing}
      onClick={() => void click()}
      aria-pressed={on}
      className={cn(
        "tap flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border px-3 text-sm disabled:opacity-40",
        on ? "border-primary bg-primary/15 shadow-neon" : "bg-surface",
      )}
    >
      <span className="truncate text-muted-foreground">{short}</span>
      <span className="flex items-center gap-1.5 font-bold tabular-nums">
        {was ? <s className="text-xs font-normal text-muted-foreground">{fo(was)}</s> : null}
        <span className={was ? "text-gold" : on ? "text-primary" : ""}>
          {disabled ? "—" : fo(sel.odd)}
        </span>
      </span>
    </button>
  );
}

export function Seg<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly T[];
  value: T;
  onChange: (v: T) => void;
  label?: (v: T) => string;
}) {
  const t = useT();
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist">
      {items.map((it) => (
        <button
          key={it}
          type="button"
          role="tab"
          aria-selected={value === it}
          onClick={() => onChange(it)}
          className={cn(
            "tap h-10 shrink-0 rounded-full border px-4 text-sm font-semibold",
            value === it
              ? "border-primary bg-primary text-primary-foreground shadow-neon"
              : "bg-card text-muted-foreground",
          )}
        >
          {label ? label(it) : t(it)}
        </button>
      ))}
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  full,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  full?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-surface/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div
        className={cn(
          "anim-sheet relative flex w-full max-w-md flex-col rounded-t-2xl border bg-background",
          full ? "h-dvh rounded-none" : "max-h-[88dvh]",
        )}
      >
        <div className="flex items-center gap-2 border-b px-3 py-2">
          <BackButton onClick={onClose} />
          <h2 className="min-w-0 flex-1 truncate text-base font-bold">{title}</h2>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
      </div>
    </div>
  );
}

export function FavStar({
  on,
  onClick,
  label,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={on}
      className="tap grid size-9 shrink-0 place-items-center rounded-full"
    >
      <Star className={cn("size-4", on ? "fill-gold text-gold" : "text-muted-foreground")} />
    </button>
  );
}

export function Bar({ value }: { value: number }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
      <div
        className="h-full origin-left rounded-full bg-primary transition-transform duration-500"
        style={{ transform: `scaleX(${Math.min(1, Math.max(0, value))})` }}
      />
    </div>
  );
}

/** Telegram paper-plane mark. */
export function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.100-8.200c.4-.4-.1-.6-.6-.2L6.3 13 1.500 11.500c-1-.3-1-1 .2-1.500L20.500 2.800c.9-.3 1.700.2 1.400 1.500z" />
    </svg>
  );
}

export const card = "rounded-xl border bg-card-grad";
export const inputCls =
  "h-12 w-full rounded-lg border bg-surface px-3 text-base outline-hidden focus:border-primary";
export const btnPrimary =
  "tap inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-black uppercase text-primary-foreground shadow-neon disabled:opacity-40";
export const btnGold =
  "tap inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-gold-grad px-5 text-sm font-black uppercase text-gold-foreground shadow-gold disabled:opacity-40";
export const btnGhost =
  "tap inline-flex h-11 items-center justify-center gap-2 rounded-lg border bg-secondary px-4 text-sm font-semibold";
