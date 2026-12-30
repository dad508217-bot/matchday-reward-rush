import { createFileRoute } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { useState } from "react";
import { MatchCard } from "@/components/app/MatchCard";
import { TopBar } from "@/components/app/Shell";
import { Crest, Seg, card } from "@/components/app/ui";
import { league, team } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { footballQueryOptions, useFootball } from "@/lib/football";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/live")({
  loader: ({ context }) => context.queryClient.ensureQueryData(footballQueryOptions),
  head: () =>
    seo(
      "Live Matches & Scores",
      "Real football odds, live scores and final results for the EPL, La Liga and UEFA Champions League.",
    ),
  component: LivePage,
  errorComponent: () => (
    <div className="p-6 text-center text-muted-foreground">Live matches could not be loaded.</div>
  ),
  notFoundComponent: () => (
    <div className="p-6 text-center text-muted-foreground">Match not found.</div>
  ),
});

const TABS = ["Matches", "Live Scores"] as const;

function LivePage() {
  const t = useT();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Matches");
  const live = useApp((s) => s.live);
  const quickOn = useApp((s) => s.quickOn);
  const quickAmt = useApp((s) => s.quickAmt);
  const { matches, error } = useFootball();
  const available = matches.filter((m) => m.day === "live" && !m.completed);
  const scored = matches.filter((m) => m.day === "live" && !!live[m.id]);
  return (
    <div className="pb-36">
      <TopBar />
      <main className="space-y-4 p-4">
        {error && (
          <p
            role="status"
            className="rounded-lg border border-gold/50 p-3 text-xs text-muted-foreground"
          >
            {t("Real football data is unavailable. No simulated matches are shown.")}
          </p>
        )}
        <Seg items={TABS} value={tab} onChange={setTab} />
        {tab === "Matches" && (
          <>
            <div className={cn(card, "p-3", quickOn && "border-primary")}>
              <label className="flex min-h-11 items-center gap-3">
                <Zap
                  className={cn(
                    "size-5",
                    quickOn ? "fill-primary text-primary" : "text-muted-foreground",
                  )}
                />
                <span className="flex-1 font-bold">
                  {t("Quick Bet")}{" "}
                  <span className="block text-xs font-normal text-muted-foreground">
                    One tap places a single bet instantly
                  </span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  aria-label={t("Quick Bet")}
                  checked={quickOn}
                  onChange={(e) => useApp.setState({ quickOn: e.target.checked })}
                  className="size-6 accent-primary"
                />
              </label>
              {quickOn && (
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[20, 50, 100, 500].map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={quickAmt === v}
                      onClick={() => useApp.setState({ quickAmt: v })}
                      className={cn(
                        "tap h-10 rounded-md border text-sm font-bold",
                        quickAmt === v
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-surface",
                      )}
                    >
                      {v} ETB
                    </button>
                  ))}
                </div>
              )}
            </div>
            {available.map((m) => (
              <MatchCard key={m.id} m={m} />
            ))}
            {!available.length && (
              <p className="py-8 text-center text-muted-foreground">
                No live betting matches are available.
              </p>
            )}
          </>
        )}
        {tab === "Live Scores" && (
          <>
            {scored.map((m) => {
              const ls = live[m.id]!;
              return (
                <div key={m.id} className={`${card} p-3`}>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{league(m.league).name}</span>
                    <span className="font-bold text-primary">
                      {ls.status === "ft" ? "FT" : "LIVE"}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 font-semibold">
                    <span className="flex min-w-0 items-center gap-2">
                      <Crest id={m.home} size={26} />
                      <span className="truncate">{team(m.home).name}</span>
                    </span>
                    <span className="text-xl font-black tabular-nums text-primary">
                      {ls.hs} - {ls.as}
                    </span>
                    <span className="flex min-w-0 items-center justify-end gap-2">
                      <span className="truncate">{team(m.away).name}</span>
                      <Crest id={m.away} size={26} />
                    </span>
                  </div>
                </div>
              );
            })}
            {!scored.length && (
              <p className="py-8 text-center text-muted-foreground">
                No live or final scores are available.
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
