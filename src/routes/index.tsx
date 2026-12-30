import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Plane } from "lucide-react";
import { useState } from "react";
import { Hero } from "@/components/app/Hero";
import { MatchCard } from "@/components/app/MatchCard";
import { TopBar } from "@/components/app/Shell";
import { Seg } from "@/components/app/ui";
import type { Match } from "@/lib/data";
import { useT } from "@/lib/i18n";
import ogShare from "@/assets/og-share.jpg.asset.json";
import { getRequestOrigin } from "@/lib/origin.functions";
import { footballQueryOptions, useFootball } from "@/lib/football";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

const SHARE_TITLE = "4-3-3 BET | The Winning Formation";
const SHARE_DESC =
  "⚽ Real live football odds, scores and securely settled multi-bets in ETB. By KT PLC.";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [origin] = await Promise.all([
      getRequestOrigin().catch(() => ""),
      context.queryClient.ensureQueryData(footballQueryOptions),
    ]);
    return { origin };
  },
  head: ({ loaderData }) => {
    const img = loaderData?.origin ? `${loaderData.origin}${ogShare.url}` : null;
    return {
      meta: [
        { title: SHARE_TITLE },
        { name: "description", content: SHARE_DESC },
        { property: "og:title", content: SHARE_TITLE },
        { property: "og:description", content: SHARE_DESC },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: SHARE_TITLE },
        { name: "twitter:description", content: SHARE_DESC },
        ...(img
          ? [
              { property: "og:image", content: img },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
              { property: "og:image:alt", content: "4-3-3 BET, The Winning Formation" },
              { name: "twitter:image", content: img },
            ]
          : []),
      ],
    };
  },
  component: Index,
  errorComponent: () => (
    <div className="p-6 text-center">
      <p className="text-muted-foreground">Football matches could not be loaded.</p>
      <Link
        to="/"
        className="mt-3 inline-flex h-11 items-center rounded-lg bg-primary px-4 font-bold text-primary-foreground"
      >
        Try again
      </Link>
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-6 text-center">
      <Link to="/" className="text-primary">
        Go home
      </Link>
    </div>
  ),
});

const FILTERS = ["All", "Live", "Today", "Tomorrow"] as const;

function Index() {
  const t = useT();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const favLeagues = useApp((s) => s.favLeagues);
  const favTeams = useApp((s) => s.favTeams);
  const { matches, error } = useFootball();
  const isFav = (m: Match) =>
    favLeagues.includes(m.league) || favTeams.includes(m.home) || favTeams.includes(m.away);
  const list = matches.filter(
    (m) => !m.completed && (filter === "All" || m.day === filter.toLowerCase()),
  );
  const pin = (a: Match[]) => [...a.filter(isFav), ...a.filter((m) => !isFav(m))];
  const live = pin(list.filter((m) => m.day === "live"));
  const rest = pin(list.filter((m) => m.day !== "live"));
  const chip =
    "tap flex h-10 shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium text-foreground/90";
  return (
    <div className="pb-36">
      <TopBar />
      <main className="space-y-4">
        <Hero />
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4">
          <Link
            to="/"
            className={cn(
              chip,
              "border-primary bg-primary font-bold text-primary-foreground shadow-neon",
            )}
          >
            ⚽ {t("Football")}
          </Link>
          <Link to="/live" className={chip}>
            <span className="anim-live size-2.5 rounded-full bg-live" /> {t("Live")}
          </Link>
          <Link to="/game/$id" params={{ id: "aviator" }} className={chip}>
            <Plane className="size-4" /> {t("Aviator")}
          </Link>
          <Link to="/casino" className={chip}>
            {t("Casino")}
          </Link>
        </div>
        {error && (
          <p
            role="status"
            className="mx-4 rounded-lg border border-gold/50 p-3 text-xs text-muted-foreground"
          >
            {t("Real football data is unavailable. No simulated matches are shown.")}
          </p>
        )}
        <div className="px-4">
          <Seg items={FILTERS} value={filter} onChange={setFilter} />
        </div>
        {live.length > 0 && (
          <section className="space-y-3 px-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black uppercase">
                {t("LIVE MATCHES")} <span className="text-muted-foreground">({live.length})</span>
              </h2>
              <Link to="/live" className="flex h-10 items-center gap-1 text-sm text-primary">
                {t("See All")} <ChevronRight className="size-4" />
              </Link>
            </div>
            {live.map((m) => (
              <MatchCard key={m.id} m={m} />
            ))}
          </section>
        )}
        {rest.length > 0 && (
          <section className="space-y-3 px-4">
            <h2 className="text-lg font-black uppercase">
              {t("Upcoming")} <span className="text-muted-foreground">({rest.length})</span>
            </h2>
            {rest.map((m) => (
              <MatchCard key={m.id} m={m} />
            ))}
          </section>
        )}
        {!live.length && !rest.length && (
          <p className="px-4 py-8 text-center text-muted-foreground">
            {t("No matches for this filter.")}
          </p>
        )}
      </main>
    </div>
  );
}
