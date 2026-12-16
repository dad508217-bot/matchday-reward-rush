import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, CirclePlus, Copy, Home, Radio, ReceiptText, Search, Spade, Trash2, User, Wallet, X } from "lucide-react";
import { useState } from "react";
import { GAMES, LEAGUES, MATCHES, TEAMS, matchTitle } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { COUNTRIES } from "@/lib/countries";
import { TELEGRAM_GROUP, accountId, fmt, passwordError, slipTotals, userLabel, validEmail, validIntlPhone } from "@/lib/rules";
import { PRESET_CODES, winnerSel } from "@/lib/sel";
import { useApp, type Sel } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Sheet, SoundToggle, TelegramIcon, btnGhost, btnPrimary, inputCls, useFo } from "./ui";

export function Logo() {
  return (
    <Link to="/" aria-label="4-3-3 BET home" className="flex shrink-0 flex-col items-center whitespace-nowrap leading-none">
      <span className="neon-text text-[2rem] font-black min-[400px]:text-[2.6rem] italic tracking-tighter">4-3-3</span>
      <span className="gold-text -mt-0.5 text-sm font-black tracking-[0.4em]">BET</span>
    </Link>
  );
}

export function TopBar() {
  const t = useT();
  const balance = useApp((s) => s.balance);
  const lang = useApp((s) => s.lang);
  const unread = useApp((s) => s.notifs.filter((n) => !n.read).length);
  const setUi = useApp((s) => s.setUi);
  return (
    <header className="sticky top-0 z-30 flex items-start justify-between gap-3 border-b bg-background/95 px-4 pb-2 pt-3 backdrop-blur-md">
      <Logo />
      <div className="flex min-w-0 flex-col items-end gap-1.5">
        <div className="flex h-10 overflow-hidden rounded-lg border bg-secondary">
          <Link to="/wallet" className="flex min-w-0 items-center gap-1.5 px-2.5 text-sm font-bold tabular-nums">
            <Wallet className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{fmt(balance)} ETB</span>
          </Link>
          <Link to="/wallet" className="tap flex items-center gap-1 bg-primary px-3 text-sm font-black text-primary-foreground shadow-neon">
            <CirclePlus className="size-4" /> {t("DEPOSIT")}
          </Link>
        </div>
        <div className="flex items-center">
          <button type="button" onClick={() => useApp.setState({ lang: lang === "en" ? "am" : "en" })} aria-label="Switch language"
            className="tap mr-1 h-9 shrink-0 rounded-full border bg-card px-2 text-[11px] font-bold">
            <span className={lang === "en" ? "text-primary" : "text-muted-foreground"}>EN</span>
            <span className="px-0.5 text-muted-foreground">|</span>
            <span className={lang === "am" ? "text-primary" : "text-muted-foreground"}>አማ</span>
          </button>
          <SoundToggle className="size-9 border-0 bg-transparent" />
          <a href={TELEGRAM_GROUP} target="_blank" rel="noreferrer" aria-label="Telegram support" className="tap grid size-9 shrink-0 place-items-center rounded-full">
            <TelegramIcon className="size-5 text-muted-foreground" />
          </a>
          <button type="button" aria-label="Search" onClick={() => setUi({ search: true })} className="tap grid size-9 shrink-0 place-items-center rounded-full">
            <Search className="size-5 text-muted-foreground" />
          </button>
          <button type="button" aria-label="Notifications" onClick={() => setUi({ notifs: true })} className="tap relative grid size-9 shrink-0 place-items-center rounded-full">
            <Bell className="size-5 text-muted-foreground" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid min-w-4.5 place-items-center rounded-full bg-live px-1 text-[10px] font-bold leading-[1.125rem]">{unread}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}

const NAV = [
  { to: "/", label: "Home", icon: Home }, { to: "/live", label: "Live", icon: Radio }, { to: "/my-bets", label: "My Bets", icon: ReceiptText },
  { to: "/casino", label: "Casino", icon: Spade }, { to: "/menu", label: "Menu / Profile", icon: User },
] as const;

export function BottomNav() {
  const t = useT();
  return (
    <nav aria-label="Main" className="safe-b fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-md grid-cols-5 border-t bg-background/95 backdrop-blur-md">
      {NAV.map((n) => (
        <Link key={n.to} to={n.to} activeOptions={{ exact: true }}
          className="tap flex h-16 flex-col items-center justify-center gap-1 border-t-2 border-transparent text-[11px] text-muted-foreground"
          activeProps={{ className: "!border-primary !text-primary bg-primary/5" }}>
          <n.icon className="size-6" />
          <span className="truncate">{t(n.label)}</span>
        </Link>
      ))}
    </nav>
  );
}

export function SlipPill() {
  const t = useT();
  const fo = useFo();
  const slip = useApp((s) => s.slip);
  const setUi = useApp((s) => s.setUi);
  if (!slip.length) return null;
  const total = slip.reduce((a, s) => a * s.odd, 1);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[4.75rem] z-40 mx-auto flex max-w-md justify-center px-4">
      <button type="button" onClick={() => setUi({ slip: true })}
        className="tap anim-pop pointer-events-auto flex h-12 items-center gap-2 rounded-full border bg-secondary/95 px-5 text-sm font-bold shadow-neon backdrop-blur-md">
        {t("BETSLIP")}
        <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">{slip.length}</span>
        <span className="font-normal text-muted-foreground">— {t("Total Odds")}:</span>
        <span className="text-primary tabular-nums">{fo(total)}</span>
      </button>
    </div>
  );
}

export function SlipSheet() {
  const t = useT();
  const fo = useFo();
  const open = useApp((s) => s.ui.slip);
  const slip = useApp((s) => s.slip);
  const freeBet = useApp((s) => s.freeBet);
  const [stake, setStake] = useState("100");
  const [free, setFree] = useState(false);
  const [code, setCode] = useState("");
  const [made, setMade] = useState("");
  const st = Number(stake) || 0;
  const tot = slipTotals(st, slip.map((s) => s.odd));
  const close = () => useApp.getState().setUi({ slip: false });
  const place = () => {
    const s = useApp.getState();
    const err = s.placeTicket(st, slip, "sport", free && freeBet > 0);
    if (err) return s.toast("error", err);
    useApp.setState({ slip: [] });
    setMade("");
    close();
    s.toast("info", "Bet placed ✅", `Stake ${fmt(st)} ETB · Potential win ${fmt(tot.potential)} ETB`);
  };
  const load = () => {
    const s = useApp.getState();
    const k = code.trim().toUpperCase().replace(/^#?/, "#");
    const preset = PRESET_CODES[k]?.map(([m, p]) => winnerSel(m, p)).filter((x): x is Sel => !!x);
    const found = s.codes[k] ?? preset;
    if (!found?.length) return s.toast("error", "Booking code not found");
    useApp.setState({ slip: found });
    s.toast("info", `Booking code ${k} loaded`, `${found.length} selections added`);
    setCode("");
  };
  const gen = () => {
    const c = `#433-${Math.floor(100 + Math.random() * 900)}`;
    useApp.setState((s) => ({ codes: { ...s.codes, [c]: slip } }));
    setMade(c);
  };
  return (
    <Sheet open={open} onClose={close} title={`${t("Bet Slip")} (${slip.length})`}>
      <div className="space-y-3">
        <div className="flex gap-2">
          <input aria-label={t("Booking Code")} value={code} onChange={(e) => setCode(e.target.value)} placeholder="#433-892" className={inputCls} />
          <button type="button" onClick={load} className={btnGhost + " h-12 shrink-0"}>{t("Load")}</button>
        </div>
        {!slip.length && <p className="py-8 text-center text-muted-foreground">{t("Your bet slip is empty")}</p>}
        {slip.map((s) => (
          <div key={s.key} className="flex items-center gap-2 rounded-lg border bg-card p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{s.label}</p>
              <p className="truncate text-xs text-muted-foreground">{s.title}</p>
            </div>
            <span className="font-bold text-primary tabular-nums">{fo(s.odd)}</span>
            <button type="button" aria-label={`Remove ${s.label}`} onClick={() => useApp.getState().toggleSel(s)} className="tap grid size-10 place-items-center rounded-full text-muted-foreground">
              <X className="size-4" />
            </button>
          </div>
        ))}
        {slip.length > 0 && (
          <>
            <div className="flex items-center justify-between gap-2">
              <button type="button" onClick={gen} className={btnGhost}>{t("Generate Booking Code")}</button>
              <button type="button" onClick={() => useApp.setState({ slip: [] })} aria-label="Clear slip" className="tap grid size-11 place-items-center rounded-lg border text-muted-foreground">
                <Trash2 className="size-4" />
              </button>
            </div>
            {made && (
              <button type="button" onClick={() => { void navigator.clipboard?.writeText(made); useApp.getState().toast("info", "Booking code copied", made); }}
                className="tap flex w-full items-center justify-between rounded-lg border border-dashed border-gold bg-gold/10 px-4 py-3">
                <span className="text-sm text-muted-foreground">{t("Booking Code")}</span>
                <span className="flex items-center gap-2 text-lg font-black text-gold">{made} <Copy className="size-4" /></span>
              </button>
            )}
            <div className="rounded-lg border bg-card p-3">
              <div className="flex items-center gap-2">
                <label htmlFor="slip-stake" className="text-sm text-muted-foreground">{t("Stake")} (ETB)</label>
                <input id="slip-stake" inputMode="decimal" value={stake} onChange={(e) => setStake(e.target.value.replace(/[^\d.]/g, ""))} className={inputCls + " ml-auto w-32 text-right font-bold"} />
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {[50, 100, 500, 1000].map((v) => (
                  <button key={v} type="button" onClick={() => setStake(String(v))} className="tap h-10 rounded-md border bg-surface text-sm font-semibold">{v}</button>
                ))}
              </div>
              {freeBet > 0 && (
                <label className="mt-3 flex h-11 items-center gap-2 text-sm">
                  <input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} className="size-5 accent-primary" />
                  {t("Free Bet")}: <b className="text-gold">{fmt(freeBet)} ETB</b>
                </label>
              )}
            </div>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">{t("Total Odds")}</dt><dd className="font-bold tabular-nums">{fo(tot.total)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t("Multi-Bet Bonus")} {tot.pct ? `(+${tot.pct}%)` : ""}</dt>
                <dd className={cn("font-bold tabular-nums", tot.pct ? "text-gold" : "text-muted-foreground")}>{tot.pct ? `+${fmt(tot.bonus)} ETB` : slip.length < 3 ? `${3 - slip.length} more for +10%` : "—"}</dd>
              </div>
              <div className="flex justify-between text-base"><dt>{t("Potential Win")}</dt><dd className="font-black text-primary tabular-nums">{fmt(tot.potential)} ETB</dd></div>
            </dl>
            <button type="button" onClick={place} className={btnPrimary + " w-full"}>{t("PLACE BET")}</button>
          </>
        )}
      </div>
    </Sheet>
  );
}

export function Toasts() {
  const toasts = useApp((s) => s.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[70] mx-auto flex max-w-md flex-col gap-2 px-3">
      {toasts.map((t) => (
        <div key={t.id} role="status"
          className={cn("anim-pop pointer-events-auto rounded-xl border bg-popover/95 px-4 py-3 shadow-lg backdrop-blur-md",
            t.kind === "goal" && "border-primary shadow-neon", t.kind === "win" && "border-gold shadow-gold", t.kind === "error" && "border-destructive")}>
          <p className={cn("text-sm font-bold", t.kind === "goal" && "text-primary", t.kind === "win" && "text-gold", t.kind === "error" && "text-destructive")}>{t.title}</p>
          {t.body && <p className="mt-0.5 text-xs text-muted-foreground">{t.body}</p>}
        </div>
      ))}
    </div>
  );
}

export function LoginModal() {
  const t = useT();
  const open = useApp((s) => s.ui.login);
  const [mode, setMode] = useState<"phone" | "email">("phone");
  const [ci, setCi] = useState(0);
  const [picking, setPicking] = useState(false);
  const [cq, setCq] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const c = COUNTRIES[ci] ?? COUNTRIES[0]!;
  const close = () => { useApp.getState().setUi({ login: false }); setPw(""); setErr(""); setPicking(false); setCq(""); };
  const submit = () => {
    const s = useApp.getState();
    let id: string;
    if (mode === "phone") {
      if (!validIntlPhone(c[2], phone)) return setErr(c[2] === "251" ? "Enter 9 digits starting with 9 or 7" : "Enter a valid phone number");
      id = accountId(c[2], phone);
    } else {
      if (!validEmail(email)) return setErr("Enter a valid email address");
      id = email.trim().toLowerCase();
    }
    const e = passwordError(pw, s.lastUser?.phone === id ? s.lastUser.pin : null);
    if (e) return setErr(e);
    const u = { phone: id, pin: pw };
    useApp.setState({ user: u, lastUser: u, refCode: s.refCode || `433${id.replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase()}` });
    s.toast("info", "Welcome to 4-3-3 BET", userLabel(id));
    close();
  };
  const k = cq.trim().toLowerCase().replace(/^\+/, "");
  const found = COUNTRIES.map((x, i) => [x, i] as const).filter(([x]) => !k || x[1].toLowerCase().includes(k) || x[2].startsWith(k));
  const tabCls = (on: boolean) => cn("tap h-11 rounded-lg border text-sm font-bold", on ? "border-primary bg-primary/15 text-primary" : "bg-surface");
  return (
    <Sheet open={open} onClose={close} title={t("Login / Register")}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={mode === "phone"} onClick={() => { setMode("phone"); setErr(""); }} className={tabCls(mode === "phone")}>📱 {t("Phone")}</button>
          <button type="button" aria-pressed={mode === "email"} onClick={() => { setMode("email"); setErr(""); }} className={tabCls(mode === "email")}>✉️ {t("Email")}</button>
        </div>
        {mode === "phone" ? (
          <div>
            <label htmlFor="lg-phone" className="mb-1 block text-sm text-muted-foreground">{t("Phone number")}</label>
            <div className="flex gap-2">
              <button type="button" aria-expanded={picking} aria-label={`Country code: ${c[1]} +${c[2]}`} onClick={() => setPicking((v) => !v)}
                className="tap flex h-12 shrink-0 items-center gap-1 rounded-lg border bg-secondary px-3 font-bold">{c[0]} +{c[2]} <span className="text-xs text-muted-foreground">▾</span></button>
              <input id="lg-phone" inputMode="numeric" autoComplete="tel-national" maxLength={c[2] === "251" ? 9 : 12} placeholder={c[2] === "251" ? "9XX XXX XXX" : "Phone number"} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className={inputCls + " min-w-0"} />
            </div>
            {picking && (
              <div className="mt-2 rounded-lg border bg-card p-2">
                <input autoFocus aria-label={t("Search country")} placeholder={t("Search country")} value={cq} onChange={(e) => setCq(e.target.value)} className={inputCls + " h-11"} />
                <ul className="mt-2 max-h-52 overflow-y-auto overscroll-contain">
                  {found.map(([x, i]) => (
                    <li key={x[1]}>
                      <button type="button" onClick={() => { setCi(i); setPicking(false); setCq(""); setPhone(""); setErr(""); }}
                        className={cn("tap flex h-11 w-full items-center gap-2 rounded-md px-2 text-left text-sm", i === ci && "bg-primary/15 text-primary")}>
                        <span>{x[0]}</span><span className="min-w-0 flex-1 truncate">{x[1]}</span><b className="tabular-nums">+{x[2]}</b>
                      </button>
                    </li>
                  ))}
                  {!found.length && <li className="p-3 text-center text-sm text-muted-foreground">—</li>}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div>
            <label htmlFor="lg-email" className="mb-1 block text-sm text-muted-foreground">{t("Email address")}</label>
            <input id="lg-email" type="email" inputMode="email" autoComplete="email" placeholder="name@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          </div>
        )}
        <div>
          <label htmlFor="lg-pw" className="mb-1 block text-sm text-muted-foreground">{t("Password")}</label>
          <input id="lg-pw" type="password" autoComplete="current-password" placeholder="••••••" value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} />
        </div>
        {err && <p role="alert" className="text-sm text-destructive">{t(err)}</p>}
        <button type="submit" className={btnPrimary + " w-full"}>{t("Continue")}</button>
        <p className="text-center text-xs text-muted-foreground">{t("New here? Your account is created automatically. 18+ only.")}</p>
      </form>
    </Sheet>
  );
}

export function SearchModal() {
  const t = useT();
  const nav = useNavigate();
  const open = useApp((s) => s.ui.search);
  const codes = useApp((s) => s.codes);
  const [q, setQ] = useState("");
  const close = () => { useApp.getState().setUi({ search: false }); setQ(""); };
  const k = q.trim().toLowerCase();
  const has = (s: string) => s.toLowerCase().includes(k);
  const teams = k ? TEAMS.filter((x) => has(x.name)).slice(0, 6) : [];
  const leagues = k ? LEAGUES.filter((x) => has(x.name) || has(x.short)) : [];
  const games = k ? GAMES.filter((x) => has(x.name)) : [];
  const matches = k ? MATCHES.filter((m) => has(matchTitle(m)) || leagues.some((l) => l.id === m.league)).slice(0, 8) : [];
  const allCodes = [...Object.keys(PRESET_CODES), ...Object.keys(codes)];
  const found = k.length > 2 ? allCodes.filter((c) => has(c)) : [];
  const row = "tap flex min-h-12 w-full items-center gap-2 rounded-lg border bg-card px-3 text-left text-sm";
  const go = (fn: () => void) => () => { close(); fn(); };
  const empty = k && !teams.length && !matches.length && !games.length && !found.length;
  return (
    <Sheet open={open} onClose={close} title={t("Search")} full>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted-foreground" />
        <input autoFocus aria-label={t("Search")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Teams, leagues, games, booking codes" className={inputCls + " pl-10"} />
      </div>
      <div className="mt-4 space-y-2">
        {!k && <p className="text-sm text-muted-foreground">Try "Arsenal", "Ethiopian", "Jebena" or "#433-892".</p>}
        {empty && <p className="text-sm text-muted-foreground">No results for "{q}".</p>}
        {matches.map((m) => (
          <button key={m.id} type="button" className={row} onClick={go(() => void nav({ to: "/match/$id", params: { id: m.id } }))}>⚽ <span className="truncate">{matchTitle(m)}</span></button>
        ))}
        {teams.map((x) => (
          <button key={x.id} type="button" className={row} onClick={go(() => void nav({ to: "/club/$id", params: { id: x.id } }))}>🛡️ <span className="truncate">{x.name} · club</span></button>
        ))}
        {games.map((g) => (
          <button key={g.id} type="button" className={row} onClick={go(() => void nav({ to: "/game/$id", params: { id: g.id } }))}>🎮 <span className="truncate">{g.name}</span></button>
        ))}
        {found.map((c) => (
          <button key={c} type="button" className={row} onClick={go(() => {
            const s = useApp.getState();
            const sels = s.codes[c] ?? PRESET_CODES[c]?.map(([m, p]) => winnerSel(m, p)).filter((x): x is Sel => !!x) ?? [];
            useApp.setState({ slip: sels });
            s.setUi({ slip: true });
          })}>🎟️ <span className="truncate">Booking code {c}</span></button>
        ))}
      </div>
    </Sheet>
  );
}

export function NotifPanel() {
  const t = useT();
  const open = useApp((s) => s.ui.notifs);
  const notifs = useApp((s) => s.notifs);
  const close = () => {
    useApp.setState((s) => ({ notifs: s.notifs.map((n) => ({ ...n, read: true })), ui: { ...s.ui, notifs: false } }));
  };
  return (
    <Sheet open={open} onClose={close} title={t("Notifications")}>
      <ul className="space-y-2">
        {notifs.map((n) => (
          <li key={n.id} className={cn("rounded-lg border bg-card p-3", !n.read && "border-primary/60")}>
            <p className="text-sm font-bold">{n.title}</p>
            <p className="text-xs text-muted-foreground">{n.body}</p>
          </li>
        ))}
        {!notifs.length && <li className="py-8 text-center text-muted-foreground">No notifications</li>}
      </ul>
    </Sheet>
  );
}
