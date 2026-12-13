import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, Page, Seg, btnGold, btnPrimary, card } from "@/components/app/ui";
import { LEADERBOARD } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { fmt, vipTier } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { todayStr, useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/rewards")({
  head: () => seo("Rewards", "Spin the Daily Free Wheel, complete Daily Missions, climb VIP tiers, claim weekly cashback and see the weekly winners leaderboard."),
  component: Rewards,
});

const TABS = ["Daily Free Wheel", "Daily Missions", "VIP", "Leaderboard"] as const;
const PRIZES = [{ fb: 10 }, { fb: 20 }, { fs: 1 }, { fb: 30 }, { fb: 50 }, { fs: 3 }, { fb: 15 }, { fb: 25 }] as { fb?: number; fs?: number }[];
const MISSIONS = [
  { id: "bets3", text: "Place 3 bets today", goal: 3, key: "bets", reward: 50 },
  { id: "dep", text: "Deposit 100 ETB or more today", goal: 100, key: "deposited", reward: 20 },
  { id: "rounds5", text: "Play 5 mini-game rounds today", goal: 5, key: "rounds", reward: 25 },
] as const;

function Wheel() {
  const t = useT();
  const lastWheel = useApp((s) => s.lastWheel);
  const [rot, setRot] = useState(0);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState("");
  const used = lastWheel === todayStr();
  const spin = () => {
    const s = useApp.getState();
    if (!s.user) return s.setUi({ login: true });
    const i = Math.floor(Math.random() * PRIZES.length);
    setBusy(true);
    setRot((r) => r - (r % 360) + 360 * 5 + (360 - i * 45 - 22.5));
    setTimeout(() => {
      const p = PRIZES[i]!;
      useApp.setState({ lastWheel: todayStr() });
      if (p.fb) s.addFree(p.fb, "Daily Free Wheel");
      else useApp.setState((st) => ({ freeSpins: st.freeSpins + (p.fs ?? 0) }));
      const text = p.fb ? `${p.fb} ETB Free Bet` : `${p.fs} Free Spin${p.fs === 1 ? "" : "s"} on Habesha 777`;
      setRes(`You won ${text}!`);
      s.toast("win", "Daily Free Wheel", `You won ${text}`);
      setBusy(false);
    }, 4200);
  };
  return (
    <section className={`${card} flex flex-col items-center gap-4 p-4`}>
      <div className="relative w-64 max-w-full">
        <span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 text-2xl">🔻</span>
        <div className="gpu relative aspect-square w-full rounded-full border-4 border-gold shadow-gold" style={{ transform: `rotate(${rot}deg)`, transition: "transform 4s cubic-bezier(0.15,0.85,0.2,1)", background: "conic-gradient(var(--primary) 0 45deg, var(--secondary) 0 90deg, var(--gold) 0 135deg, var(--secondary) 0 180deg, var(--primary) 0 225deg, var(--gold) 0 270deg, var(--secondary) 0 315deg, var(--muted) 0)" }}>
          {PRIZES.map((p, i) => (
            <span key={i} className="absolute left-1/2 top-1/2 block h-1/2 w-10 origin-top -translate-x-1/2 text-center text-xs font-black" style={{ transform: `rotate(${i * 45 + 22.5 + 180}deg)` }}>
              <span className={cn("absolute bottom-3 left-0 block w-full rotate-180", [1, 3, 6, 7].includes(i) ? "text-foreground" : "text-primary-foreground")}>{p.fb ? `${p.fb} ETB` : `${p.fs}× Spin`}</span>
            </span>
          ))}
        </div>
      </div>
      {res && <p role="status" className="text-center font-bold text-gold">{res}</p>}
      <button type="button" disabled={busy || used} onClick={spin} className={btnGold + " w-full"}>{used ? "Come back tomorrow" : t("SPIN")}</button>
      <p className="text-center text-xs text-muted-foreground">One free spin every day: win 10–50 ETB Free Bets or Free Spins.</p>
    </section>
  );
}

function Rewards() {
  const t = useT();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Daily Free Wheel");
  const day = useApp((s) => s.day);
  const points = useApp((s) => s.points);
  const cashback = useApp((s) => s.cashback);
  const user = useApp((s) => s.user);
  const d = day.date === todayStr() ? day : { ...day, bets: 0, deposited: 0, rounds: 0, claimed: [] as string[] };
  const vip = vipTier(points);
  const claim = (id: string, reward: number, text: string) => {
    const s = useApp.getState();
    const cur = s.today();
    useApp.setState({ day: { ...cur, claimed: [...cur.claimed, id] } });
    s.addFree(reward, `Mission: ${text}`);
    s.toast("win", "Mission complete", `+${reward} ETB Free Bet`);
  };
  return (
    <Page title={t("Rewards")}>
      <Seg items={TABS} value={tab} onChange={setTab} />
      {tab === "Daily Free Wheel" && <Wheel />}
      {tab === "Daily Missions" && MISSIONS.map((m) => {
        const val = d[m.key];
        const done = val >= m.goal;
        const claimed = d.claimed.includes(m.id);
        return (
          <section key={m.id} className={`${card} space-y-2 p-4`}>
            <div className="flex items-start justify-between gap-3">
              <p className="font-bold">{m.text}</p>
              <span className="shrink-0 rounded-full bg-gold/15 px-2 py-0.5 text-xs font-black text-gold">{m.reward} ETB Free Bet</span>
            </div>
            <Bar value={val / m.goal} />
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground tabular-nums">{Math.min(val, m.goal)} / {m.goal}</span>
              <button type="button" disabled={!done || claimed} onClick={() => claim(m.id, m.reward, m.text)} className={btnPrimary + " h-11"}>{claimed ? t("Claimed") : t("Claim")}</button>
            </div>
          </section>
        );
      })}
      {tab === "VIP" && (
        <section className={`${card} space-y-4 p-4`}>
          <div>
            <p className="text-sm text-muted-foreground">{t("VIP Level")}</p>
            <p className="gold-text text-3xl font-black">{vip.name}</p>
            <p className="text-xs text-muted-foreground">{points.toLocaleString("en-US")} points · 1 point per 10 ETB staked</p>
          </div>
          <Bar value={vip.progress} />
          <ol className="grid grid-cols-4 gap-1 text-center text-xs">
            {vip.tiers.map((x, i) => <li key={x.name} className={cn("rounded-md border p-2 font-bold", i <= vip.index ? "border-gold text-gold" : "text-muted-foreground")}>{x.name}<span className="block font-normal">{x.min.toLocaleString("en-US")}</span></li>)}
          </ol>
          <div className="rounded-lg border bg-surface p-3">
            <p className="text-sm">{t("Weekly Cashback")}: <b className="text-primary">{fmt(cashback)} ETB</b></p>
            <button type="button" disabled={cashback < 1 || !user} onClick={() => { const s = useApp.getState(); s.credit(cashback, "Bonus", "Weekly cashback"); useApp.setState({ cashback: 0 }); s.toast("win", "Cashback claimed", `+${fmt(cashback)} ETB`); }} className={btnGold + " mt-2 w-full"}>{t("Claim Weekly Cashback")}</button>
          </div>
        </section>
      )}
      {tab === "Leaderboard" && (
        <section className={`${card} divide-y`}>
          <p className="p-3 text-sm font-bold">Top weekly winners · bonus rewards paid every Monday</p>
          {LEADERBOARD.map(([who, won, bonus], i) => (
            <div key={who} className="flex items-center gap-3 p-3 text-sm">
              <span className={cn("grid size-8 place-items-center rounded-full font-black", i < 3 ? "bg-gold-grad text-gold-foreground" : "bg-secondary")}>{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{who}<span className="block text-xs text-muted-foreground">Won {won.toLocaleString("en-US")} ETB</span></span>
              <b className="text-gold">+{bonus.toLocaleString("en-US")} ETB</b>
            </div>
          ))}
        </section>
      )}
    </Page>
  );
}
