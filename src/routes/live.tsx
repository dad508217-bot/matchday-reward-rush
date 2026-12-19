import { createFileRoute } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { useState } from "react";
import { MatchCard } from "@/components/app/MatchCard";
import { TopBar } from "@/components/app/Shell";
import { Crest, Seg, card } from "@/components/app/ui";
import { LEAGUES, MATCHES, league, standings, team } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { footballQueryOptions, useFootball } from "@/lib/football";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/live")({
  loader: ({ context }) => context.queryClient.ensureQueryData(footballQueryOptions),
  head: () => seo("Live Matches, Scores & Tables", "Real football odds with 1-click Quick Bet, live scores and league tables for EPL, La Liga and the UEFA Champions League."),
  component: LivePage,
  errorComponent: () => <div className="p-6 text-center text-muted-foreground">Live matches could not be loaded.</div>,
  notFoundComponent: () => <div className="p-6 text-center text-muted-foreground">Match not found.</div>,
});

const TABS = ["Matches", "Live Scores", "Tables"] as const;
const FT = [["ars", 2, 0, "new"], ["bar", 3, 1, "atm"], ["fas", 1, 1, "hdy"], ["bay", 2, 2, "int"]] as const;

function LivePage() {
  const t = useT();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Matches");
  const [lg, setLg] = useState("epl");
  const live = useApp((s) => s.live);
  const quickOn = useApp((s) => s.quickOn);
  const quickAmt = useApp((s) => s.quickAmt);
  const { matches, real, error } = useFootball();
  const liveMatches = matches.filter((m) => m.day === "live");
  return (
    <div className="pb-36">
      <TopBar />
      <main className="space-y-4 p-4">
        {error && <p role="status" className="rounded-lg border border-gold/50 p-3 text-xs text-muted-foreground">{t("Live provider unavailable; showing saved fixtures.")}</p>}
        <Seg items={TABS} value={tab} onChange={setTab} />
        {tab === "Matches" && (
          <>
            <div className={cn(card, "p-3", quickOn && "border-primary")}>
              <label className="flex min-h-11 items-center gap-3">
                <Zap className={cn("size-5", quickOn ? "fill-primary text-primary" : "text-muted-foreground")} />
                <span className="flex-1 font-bold">{t("Quick Bet")} <span className="block text-xs font-normal text-muted-foreground">One tap places a single bet instantly</span></span>
                <input type="checkbox" role="switch" aria-label={t("Quick Bet")} checked={quickOn} onChange={(e) => useApp.setState({ quickOn: e.target.checked })} className="size-6 accent-primary" />
              </label>
              {quickOn && (
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[20, 50, 100, 500].map((v) => (
                    <button key={v} type="button" aria-pressed={quickAmt === v} onClick={() => useApp.setState({ quickAmt: v })}
                      className={cn("tap h-10 rounded-md border text-sm font-bold", quickAmt === v ? "border-primary bg-primary text-primary-foreground" : "bg-surface")}>{v} ETB</button>
                  ))}
                </div>
              )}
            </div>
            {liveMatches.map((m) => <MatchCard key={m.id} m={m} />)}
          </>
        )}
        {tab === "Live Scores" && (
          <>
            {liveMatches.map((m) => {
              const ls = live[m.id];
              if (!ls) return null;
              return (
                <div key={m.id} className={`${card} p-3`}>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{league(m.league).name}</span>
                    <span className="font-bold text-primary">{ls.status === "ft" ? "FT" : `${ls.min}'`}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 font-semibold">
                    <span className="flex min-w-0 items-center gap-2"><Crest id={m.home} size={26} /><span className="truncate">{team(m.home).name}</span></span>
                    <span className="text-xl font-black tabular-nums text-primary">{ls.hs} - {ls.as}</span>
                    <span className="flex min-w-0 items-center justify-end gap-2"><span className="truncate">{team(m.away).name}</span><Crest id={m.away} size={26} /></span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">⚽ {ls.scorers.length ? ls.scorers.join(", ") : "No goals yet"} · 🚩 {ls.cor} corners</p>
                </div>
              );
            })}
            {!real && <h2 className="pt-2 text-sm font-bold uppercase text-muted-foreground">Full time</h2>}
            {!real && FT.map(([h, hs, as, a]) => (
              <div key={h} className={`${card} grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 p-3 text-sm font-semibold`}>
                <span className="truncate">{team(h).name}</span>
                <span className="font-black tabular-nums">{hs} - {as}</span>
                <span className="truncate text-right">{team(a).name}</span>
              </div>
            ))}
          </>
        )}
        {tab === "Tables" && (
          <>
            <Seg items={LEAGUES.filter((l) => l.id !== "nba").map((l) => l.id)} value={lg} onChange={setLg} label={(id) => league(id).short} />
            <div className={`${card} overflow-hidden`}>
              <table className="w-full text-sm">
                <caption className="border-b p-3 text-left font-bold">{league(lg).name}</caption>
                <thead className="text-xs text-muted-foreground">
                  <tr><th className="p-2 text-left">#</th><th className="p-2 text-left">Team</th><th className="p-2">P</th><th className="p-2">W</th><th className="p-2">D</th><th className="p-2">L</th><th className="p-2">GD</th><th className="p-2">Pts</th></tr>
                </thead>
                <tbody>
                  {standings(lg).map((r, i) => (
                    <tr key={r.name} className="border-t tabular-nums">
                      <td className={cn("p-2 font-bold", i < 3 && "text-primary")}>{i + 1}</td>
                      <td className="max-w-0 truncate p-2 font-medium" style={{ width: "50%" }}>{r.name}</td>
                      <td className="p-2 text-center">{r.p}</td><td className="p-2 text-center">{r.w}</td><td className="p-2 text-center">{r.d}</td><td className="p-2 text-center">{r.l}</td>
                      <td className="p-2 text-center">{r.gd > 0 ? `+${r.gd}` : r.gd}</td><td className="p-2 text-center font-black">{r.pts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
