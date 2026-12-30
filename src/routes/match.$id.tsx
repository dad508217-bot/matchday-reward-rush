import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { BackBar, BackButton, Crest, FavStar, Odd, Seg, card } from "@/components/app/ui";
import { MARKET_TABS, getMarkets, league, matchTitle, team } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { mkSel } from "@/lib/sel";
import { footballMatches, footballQueryOptions, useFootball } from "@/lib/football";
import { getEventBtts } from "@/lib/odds.functions";
import { boostOdd } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/match/$id")({
  loader: async ({ params, context }) => {
    const data = await context.queryClient.ensureQueryData(footballQueryOptions);
    const m = footballMatches(data).find((x) => x.id === params.id);
    if (!m) throw notFound();
    const event = !m.completed
      ? await getEventBtts({ data: { sportKey: m.league.slice(4), eventId: m.id } })
      : null;
    return { title: matchTitle(m), btts: event?.btts ?? null };
  },
  head: ({ loaderData }) =>
    seo(
      loaderData?.title ?? "Match",
      `Real provider odds${loaderData ? ` for ${loaderData.title}` : ""}: 1X2, Over/Under and both teams to score.`,
    ),
  component: MatchPage,
  notFoundComponent: () => (
    <div className="p-6 text-center">
      <p className="mb-4 text-muted-foreground">Match not found.</p>
      <BackButton />
    </div>
  ),
  errorComponent: () => (
    <div className="p-6 text-center">
      <p className="mb-4 text-muted-foreground">This match could not be loaded.</p>
      <BackButton />
    </div>
  ),
});

function MatchPage() {
  const { id } = Route.useParams();
  const t = useT();
  const { matches } = useFootball();
  const loaderData = Route.useLoaderData();
  const ls = useApp((s) => s.live[id]);
  const favTeams = useApp((s) => s.favTeams);
  const [tab, setTab] = useState("1X2");
  const found = matches.find((x) => x.id === id);
  if (!found)
    return (
      <div className="p-6 text-center">
        <p className="mb-4 text-muted-foreground">This real match is no longer available.</p>
        <BackButton />
      </div>
    );
  const hasBtts = found.realMarkets.some((m) => m.key === "btts");
  const m =
    loaderData.btts && !hasBtts
      ? {
          ...found,
          realMarkets: [
            ...found.realMarkets,
            {
              key: "btts",
              tab: "GG/NG",
              title: "Both Teams to Score",
              opts: [
                { pick: "GG", label: "Yes (GG)", odd: boostOdd(loaderData.btts.yes) },
                { pick: "NG", label: "No (NG)", odd: boostOdd(loaderData.btts.no) },
              ],
            },
          ],
        }
      : found;
  const markets = getMarkets(m).filter((x) => x.tab === tab);
  const ft = m.completed || ls?.status === "ft";
  return (
    <div className="min-h-dvh pb-36">
      <BackBar title={league(m.league).name} />
      <main className="anim-page space-y-4 p-4">
        <section
          className={`${card} grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 p-4 text-center`}
        >
          {[m.home, m.away].map((tid, i) => (
            <div
              key={tid}
              className={cn("flex min-w-0 flex-col items-center gap-1", i === 1 && "order-3")}
            >
              <Crest id={tid} size={56} />
              <p className="w-full truncate text-sm font-bold">{team(tid).name}</p>
              <FavStar
                on={favTeams.includes(tid)}
                label={`Favourite ${team(tid).name}`}
                onClick={() => useApp.getState().toggleFav("favTeams", tid)}
              />
            </div>
          ))}
          <div className="order-2">
            {ls ? (
              <>
                <p className="text-3xl font-black tabular-nums text-primary">
                  {ls.hs} - {ls.as}
                </p>
                <p className="mt-1 flex items-center justify-center gap-1.5 text-sm font-bold">
                  {!ft && <span className="anim-live size-2 rounded-full bg-live" />}{" "}
                  {ft ? "FT" : "LIVE"}
                </p>
              </>
            ) : (
              <>
                <p className="text-xl font-black">{m.time}</p>
                <p className="text-xs text-muted-foreground">
                  {t(m.day === "today" ? "Today" : "Tomorrow")}
                </p>
              </>
            )}
          </div>
        </section>
        <Seg items={MARKET_TABS} value={tab} onChange={setTab} />
        {!markets.length ? (
          <p className={`${card} p-5 text-center text-sm text-muted-foreground`}>
            {t("No real-time odds are available for this market.")}
          </p>
        ) : (
          markets.map((mk) => (
            <section key={mk.title} className={`${card} p-3`}>
              <h2 className="mb-2 text-sm font-bold">{mk.title}</h2>
              <div className={cn("grid gap-2", mk.key === "1x2" ? "grid-cols-3" : "grid-cols-2")}>
                {mk.opts.map((o) => (
                  <div key={o.pick} className="flex min-w-0">
                    <Odd
                      sel={mkSel(m, mk, o)}
                      short={mk.key === "1x2" ? o.pick : o.label}
                      disabled={ft}
                    />
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
