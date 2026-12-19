import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, btnGhost, btnGold, card } from "@/components/app/ui";
import { JACKPOT_MATCHES, team } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { JACKPOT_ENTRY as ENTRY, JACKPOT_GAMES, JACKPOT_PRIZE } from "@/lib/rules";
import { placeOnlineBet } from "@/lib/online";
import { seo } from "@/lib/seo";
import { useApp, type Sel } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/jackpot")({
  head: () => seo("4-3-3 Super Jackpot 500,000 ETB", "Pick 1X2 for 11 matches with a 100 ETB entry and compete for the 500,000 ETB 4-3-3 Super Jackpot."),
  component: Jackpot,
});


function Jackpot() {
  const t = useT();
  const [picks, setPicks] = useState<Record<number, string>>({});
  const [placing, setPlacing] = useState(false);
  const n = Object.keys(picks).length;
  const submit = async () => {
    const s = useApp.getState();
    const sels: Sel[] = JACKPOT_MATCHES.map(([h, a, day, time], i) => ({ ko: [day, time], key: `jp-${i}`, matchId: `jp-${i}`, title: `${team(h).name} vs ${team(a).name}`, market: "1x2", pick: picks[i] ?? "1", label: `Jackpot pick: ${picks[i]}`, odd: 1 }));
    setPlacing(true);
    const result = await placeOnlineBet({ stake: ENTRY, sels, kind: "jackpot" });
    setPlacing(false);
    if (result.error) return s.toast("error", result.error);
    setPicks({});
    s.toast("info", "Jackpot entry submitted ✅", `${result.ticket ? `Ticket #${result.ticket.id} · ` : ""}Results after the weekend matches. See it in My Bets.`);
  };
  return (
    <Page title={t("Super Jackpot")}>
      <section className="rounded-2xl border border-gold bg-card-grad p-5 text-center shadow-gold">
        <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">4-3-3 Super Jackpot</p>
        <p className="gold-text text-4xl font-black tabular-nums">{JACKPOT_PRIZE.toLocaleString("en-US")} ETB</p>
        <p className="mt-1 text-sm text-muted-foreground">Predict all {JACKPOT_GAMES} matches correctly · Entry {ENTRY} ETB</p>
      </section>
      <button type="button" className={btnGhost + " w-full"} onClick={() => setPicks(Object.fromEntries(JACKPOT_MATCHES.map((_, i) => [i, ["1", "X", "2"][Math.floor(Math.random() * 3)] ?? "1"])))}>🎲 Lucky pick</button>
      {JACKPOT_MATCHES.map(([h, a], i) => (
        <fieldset key={i} className={`${card} flex items-center gap-2 p-3`}>
          <legend className="sr-only">{team(h).name} vs {team(a).name}</legend>
          <span className="w-5 text-xs text-muted-foreground">{i + 1}</span>
          <span className="min-w-0 flex-1 text-sm font-semibold"><span className="block truncate">{team(h).name}</span><span className="block truncate text-muted-foreground">{team(a).name}</span></span>
          {["1", "X", "2"].map((p) => (
            <button key={p} type="button" aria-pressed={picks[i] === p} aria-label={`Match ${i + 1} pick ${p}`} onClick={() => setPicks((x) => ({ ...x, [i]: p }))}
              className={cn("tap size-11 rounded-lg border text-sm font-black", picks[i] === p ? "border-gold bg-gold-grad text-gold-foreground" : "bg-surface")}>{p}</button>
          ))}
        </fieldset>
      ))}
      <button type="button" disabled={n < JACKPOT_GAMES || placing} onClick={() => void submit()} className={btnGold + " sticky bottom-20 w-full"}>{placing ? t("Please wait…") : n < JACKPOT_GAMES ? `${n}/${JACKPOT_GAMES} picked` : `Submit entry · ${ENTRY} ETB`}</button>
    </Page>
  );
}
