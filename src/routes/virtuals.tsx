import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Page, card, useFo } from "@/components/app/ui";
import { StakeControl } from "@/components/app/games/common";
import { V_BET, V_END, V_ROUND, virtualRound } from "@/lib/data";
import { settleAll } from "@/lib/engine";
import { placeOnlineBet } from "@/lib/online";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/virtuals")({
  head: () => seo("Virtual Football League", "Fast 2-minute virtual football matches running 24/7 with instant results and ETB payouts."),
  component: Virtuals,
});

function Virtuals() {
  const t = useT();
  const fo = useFo();
  const [now, setNow] = useState(0);
  const [stake, setStake] = useState(50);
  const [placing, setPlacing] = useState(false);
  const tickets = useApp((s) => s.tickets);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => { setNow(Date.now()); settleAll(); }, 1000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <Page title={t("Virtuals")}><p className="py-10 text-center text-muted-foreground">Loading the virtual league…</p></Page>;
  const round = Math.floor(now / V_ROUND);
  const tt = now % V_ROUND;
  const betting = tt < V_BET;
  const minute = Math.min(90, Math.max(0, Math.round(((tt - V_BET) / (V_END - V_BET)) * 90)));
  const cur = virtualRound(round);
  const open = betting ? round : round + 1;
  const openFx = virtualRound(open);
  const secsToKick = Math.ceil(((betting ? V_BET - tt : V_ROUND - tt + V_BET)) / 1000);
  const bet = async (fx: (typeof cur)[number], pick: string, odd: number, label: string) => {
    const s = useApp.getState();
    setPlacing(true);
    const result = await placeOnlineBet({ stake, sels: [{ key: `${fx.id}|1x2|${pick}`, matchId: fx.id, title: `${fx.home} vs ${fx.away} (Virtual)`, market: "1x2", pick, label: `1X2: ${label}`, odd }], kind: "virtual" });
    setPlacing(false);
    if (result.error) s.toast("error", result.error);
    else s.toast("info", "Virtual bet placed", `${result.ticket ? `#${result.ticket.id} · ` : ""}${stake} ETB · ${label} @ ${odd.toFixed(2)}`);
  };
  const mine = (id: string) => tickets.filter((x) => x.sels.some((y) => y.matchId === id));
  return (
    <Page title={t("Virtuals")}>
      {!betting && (
        <section className="space-y-2">
          <h2 className="flex items-center justify-between text-sm font-bold uppercase">
            <span className="flex items-center gap-2"><span className="anim-live size-2.5 rounded-full bg-live" /> Round #{round % 10000}</span>
            <span className="text-primary tabular-nums">{tt >= V_END ? "FT" : `${minute}'`}</span>
          </h2>
          {cur.map((fx) => {
            const m = tt >= V_END ? 90 : minute;
            const hs = fx.goals.filter((g) => g.home && g.min <= m).length;
            const as = fx.goals.filter((g) => !g.home && g.min <= m).length;
            const tk = mine(fx.id);
            return (
              <div key={fx.id} className={`${card} p-3`}>
                <p className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-sm font-semibold">
                  <span className="truncate">{fx.home}</span><span className="rounded bg-surface px-2 py-0.5 text-base font-black tabular-nums text-primary">{hs} - {as}</span><span className="truncate text-right">{fx.away}</span>
                </p>
                {tk.map((x) => <p key={x.id} className="mt-1 text-xs text-muted-foreground">Your bet: {x.sels[0]?.label} · {x.stake} ETB · <b className={x.status === "won" ? "text-primary" : x.status === "lost" ? "text-destructive" : ""}>{x.status === "won" ? `Won ${x.payout.toFixed(2)} ETB` : x.status}</b></p>)}
              </div>
            );
          })}
        </section>
      )}
      <section className="space-y-2">
        <h2 className="flex items-center justify-between text-sm font-bold uppercase">
          <span>{t("Next round")} #{open % 10000}</span>
          <span className="text-gold tabular-nums">Kick-off in {secsToKick}s</span>
        </h2>
        <div className={`${card} p-3`}><StakeControl stake={stake} setStake={setStake} /></div>
        {openFx.map((fx) => (
          <div key={fx.id} className={`${card} p-3`}>
            <p className="mb-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 text-sm font-semibold"><span className="truncate">{fx.home}</span><span className="text-xs text-muted-foreground">VS</span><span className="truncate text-right">{fx.away}</span></p>
            <div className="grid grid-cols-3 gap-2">
              {(["1", "X", "2"] as const).map((p, i) => (
                <button key={p} type="button" disabled={placing} onClick={() => void bet(fx, p, fx.odds[i] ?? 2, p === "1" ? fx.home : p === "2" ? fx.away : "Draw")}
                  className="tap flex h-12 items-center justify-between rounded-lg border bg-surface px-3 text-sm"><span className="text-muted-foreground">{p}</span><b className="tabular-nums">{fo(fx.odds[i] ?? 2)}</b></button>
              ))}
            </div>
            {mine(fx.id).length > 0 && <p className="mt-2 text-xs text-primary">✓ {mine(fx.id).length} bet placed on this match</p>}
          </div>
        ))}
        <p className="text-center text-xs text-muted-foreground">Tap an odd to bet instantly. A new 2-minute match starts every 2 minutes, 24/7.</p>
      </section>
    </Page>
  );
}
