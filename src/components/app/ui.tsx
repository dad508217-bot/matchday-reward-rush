import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Star, Volume2, VolumeX, Wallet } from "lucide-react";
import { useState, type ReactNode } from "react";
import { team } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { fmt, toFraction } from "@/lib/rules";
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
    <button type="button" onClick={onClick ?? back}
      className={cn("tap inline-flex h-11 items-center gap-1.5 rounded-full border bg-secondary px-4 text-sm font-bold text-foreground", className)}>
      <ArrowLeft className="size-4" /> {t("Back")}
    </button>
  );
}

export function BalanceChip() {
  const balance = useApp((s) => s.balance);
  return (
    <Link to="/wallet" className="tap inline-flex h-10 items-center gap-1.5 rounded-lg border bg-secondary px-3 text-sm font-bold tabular-nums">
      <Wallet className="size-4 text-primary" /> {fmt(balance)} <span className="text-muted-foreground">ETB</span>
    </Link>
  );
}

export function SoundToggle() {
  const on = useApp((s) => s.sound);
  return (
    <button type="button" onClick={() => setSound(!on)} aria-pressed={on} aria-label={on ? "Mute sound" : "Unmute sound"}
      className="tap grid size-10 shrink-0 place-items-center rounded-full border bg-secondary">
      {on ? <Volume2 className="size-5 text-primary" /> : <VolumeX className="size-5 text-muted-foreground" />}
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

const TEAM_LOGOS: Record<string, string> = {
  // European Football Clubs
  rma: "https://wikimedia.org",
  mci: "https://wikimedia.org",
  ars: "https://wikimedia.org",
  che: "https://wikimedia.org",
  liv: "https://wikimedia.org",
  mun: "https://wikimedia.org",
  bar: "https://wikimedia.org",
  atm: "https://wikimedia.org",
  bay: "https://wikimedia.org",
  psg: "https://wikimedia.org",
  int: "https://wikimedia.org",
  juv: "https://wikimedia.org",
  tot: "https://wikimedia.org",
  new: "https://wikimedia.org",
  avl: "https://wikimedia.org",
  mil: "https://wikimedia.org",
  dor: "https://wikimedia.org",
  nap: "https://wikimedia.org",

  // Ethiopian Premier League Clubs
  stg: "https://wikimedia.org",
  ecf: "https://wikimedia.org",
  fas: "https://wikimedia.org",
  bdk: "https://wikimedia.org",
  hdy: "https://wikimedia.org",
  sid: "https://wikimedia.org",

  // NBA Teams
  lal: "https://wikimedia.org",
  bos: "https://wikimedia.org",
  gsw: "https://wikimedia.org",
  mia: "https://wikimedia.org",
};

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

export function Crest({ id, size = 36, link = true }: { id: string; size?: number; link?: boolean }) {
  const t = team(id);
  const logoUrl = TEAM_LOGOS[id];
  const [imgError, setImgError] = useState(false);

  const badge = logoUrl && !imgError ? (
    <span
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/95 p-1 shadow-sm ring-1 ring-white/15"
    >
      <img
        src={logoUrl}
        alt={`${t.name} logo`}
        width={size - 6}
        height={size - 6}
        loading="lazy"
        onError={() => setImgError(true)}
        className="size-full object-contain"
      />
    </span>
  ) : (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={`${t.name} crest`} className="shrink-0 drop-shadow">
      <path d="M20 2 36 7v13c0 9-7 15-16 18C11 35 4 29 4 20V7z" fill={t.c1} stroke={t.c2} strokeWidth="2.5" />
      <path d="M6 22h28" stroke={t.c2} strokeWidth="2" opacity=".55" />
      <text x="20" y="18.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill={lum(t.c1) > 0.6 ? "#111" : "#fff"} fontFamily="Roboto, sans-serif">{t.short}</text>
    </svg>
  );

  if (!link) return badge;
  return (
    <Link to="/club/$id" params={{ id }} aria-label={`${t.name} club history`} className="tap shrink-0 rounded-full p-1 -m-1">
      {badge}
    </Link>
  );
}

export function useFo() {
  const f = useApp((s) => s.oddsFmt);
  return (o: number) => (f === "frac" ? toFraction(o) : o.toFixed(2));
}

export function Odd({ sel, short, disabled, was }: { sel: Sel; short: string; disabled?: boolean; was?: number }) {
  const on = useApp((s) => s.slip.some((x) => x.key === sel.key));
  const fo = useFo();
  const click = () => {
    const s = useApp.getState();
    if (s.quickOn && s.live[sel.matchId]) {
      const err = s.placeTicket(s.quickAmt, [sel], "sport");
      if (err) s.toast("error", err);
      else s.toast("info", "Quick Bet placed", `${s.quickAmt} ETB · ${sel.label} @ ${sel.odd.toFixed(2)}`);
      return;
    }
    s.toggleSel(sel);
  };
  return (
    <button type="button" disabled={disabled} onClick={click} aria-pressed={on}
      className={cn("tap flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border px-3 text-sm disabled:opacity-40",
        on ? "border-primary bg-primary/15 shadow-neon" : "bg-surface")}>
      <span className="truncate text-muted-foreground">{short}</span>
      <span className="flex items-center gap-1.5 font-bold tabular-nums">
        {was ? <s className="text-xs font-normal text-muted-foreground">{fo(was)}</s> : null}
        <span className={was ? "text-gold" : on ? "text-primary" : ""}>{disabled ? "—" : fo(sel.odd)}</span>
      </span>
    </button>
  );
}

export function Seg<T extends string>({ items, value, onChange, label }: { items: readonly T[]; value: T; onChange: (v: T) => void; label?: (v: T) => string }) {
  const t = useT();
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist">
      {items.map((it) => (
        <button key={it} type="button" role="tab" aria-selected={value === it} onClick={() => onChange(it)}
          className={cn("tap h-10 shrink-0 rounded-full border px-4 text-sm font-semibold", value === it ? "border-primary bg-primary text-primary-foreground shadow-neon" : "bg-card text-muted-foreground")}>
          {label ? label(it) : t(it)}
        </button>
      ))}
    </div>
  );
}

export function Sheet({ open, onClose, title, children, full }: { open: boolean; onClose: () => void; title: string; children: ReactNode; full?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-surface/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div className={cn("anim-sheet relative flex w-full max-w-md flex-col rounded-t-2xl border bg-background", full ? "h-dvh rounded-none" : "max-h-[88dvh]")}>
        <div className="flex items-center gap-2 border-b px-3 py-2">
          <BackButton onClick={onClose} />
          <h2 className="min-w-0 flex-1 truncate text-base font-bold">{title}</h2>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
      </div>
    </div>
  );
}

export function FavStar({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={on} className="tap grid size-9 shrink-0 place-items-center rounded-full">
      <Star className={cn("size-4", on ? "fill-gold text-gold" : "text-muted-foreground")} />
    </button>
  );
}

