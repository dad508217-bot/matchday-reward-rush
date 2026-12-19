import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Flame, Plane } from "lucide-react";
import { useState } from "react";
import { Hero } from "@/components/app/Hero";
import { MatchCard } from "@/components/app/MatchCard";
import { TopBar } from "@/components/app/Shell";
import { Crest, Seg, card, useFo } from "@/components/app/ui";
import { MATCHES, TIPS, WINNERS, league } from "@/lib/data";
import { useL, useT } from "@/lib/i18n";
import { boostOdd } from "@/lib/rules";
import { winnerSel } from "@/lib/sel";
import ogShare from "@/assets/og-share.jpg.asset.json";
import { getRequestOrigin } from "@/lib/origin.functions";
import { footballQueryOptions, useFootball } from "@/lib/football";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

const SHARE_TITLE = "4-3-3 BET | The Winning Formation";
const SHARE_DESC = "⚽ Live football odds, boosted multi-bets, Jebena Pour, Aviator and more. Play and win in ETB. By KT PLC.";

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
  errorComponent: () => <div className="p-6 text-center"><p className="text-muted-foreground">Football matches could not be loaded.</p><Link to="/" className="mt-3 inline-flex h-11 items-center rounded-lg bg-primary px-4 font-bold text-primary-foreground">Try again</Link></div>,
  notFoundComponent: () => <div className="p-6 text-center"><Link to="/" className="text-primary">Go home</Link></div>,
});

const FILTERS = ["All", "Live", "Today", "Tomorrow"] as const;

function Ticker() {
  const t = useT();
  const items = [...WINNERS, ...WINNERS];
  return (
    <div aria-label={t("Live Winners")} className="mx-4 flex h-9 items-center overflow-hidden rounded-full border bg-card text-xs">
      <span className="z-10 flex h-full shrink-0 items-center gap-1 bg-gold-grad px-3 font-black text-gold-foreground">🏆 {t("Live Winners")}</span>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className="anim-marquee gpu flex w-max gap-6 whitespace-nowrap pl-4">
          {items.map((w, i) => (
            <span key={i} className="text-muted-foreground">
              {w[0]} · {w[1]} <b className="text-primary">+{w[2].toLocaleString("en-US")} ETB</b>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SuperBoost() {
  const t = useT();
  const l = useL();
  const fo = useFo();
  const slip = useApp((s) => s.slip);
  return (
    <section aria-label={t("Super Boost")} className="space-y-2">
      <h2 className="flex items-center gap-2 px-4 text-lg font-black uppercase">
        <Flame className="anim-flame size-5 fill-gold text-gold" /> <span className="gold-text">{t("Super Boost")}</span>
        <span className="min-w-0 truncate text-xs font-medium normal-case text-muted-foreground">{t("Boosted odds of the day")}</span>
      </h2>
      <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4">
        {MATCHES.filter((m) => m.superBoost).map((m) => {
          const sel = winnerSel(m.id, "1", m.superBoost ?? 0);
          if (!sel) return null;
          const on = slip.some((x) => x.key === sel.key);
          return (
            <div key={m.id} className="w-[78%] shrink-0 snap-start rounded-xl border border-gold/60 bg-card-grad p-3 shadow-gold">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="min-w-0 truncate">{league(m.league).short} · {l.ko(m.day, m.time)}</span>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-gold-grad px-2 py-0.5 font-black text-gold-foreground"><Flame className="size-3 fill-current" /> SUPER BOOST</span>
              </div>
              <Link to="/match/$id" params={{ id: m.id }} className="mt-2 flex items-center gap-2 font-semibold">
                <Crest id={m.home} size={28} link={false} /> <span className="min-w-0 truncate">{l.name(m.home)}</span>
                <span className="text-xs text-muted-foreground">vs</span>
                <span className="min-w-0 truncate">{l.name(m.away)}</span> <Crest id={m.away} size={28} link={false} />
              </Link>
              <button type="button" aria-pressed={on} onClick={() => useApp.getState().toggleSel(sel)}
                className={cn("tap mt-3 flex h-12 w-full items-center justify-between rounded-lg border px-3 text-sm", on ? "border-primary bg-primary/15" : "border-gold/50 bg-surface")}>
                <span className="min-w-0 truncate">{l.toWin(m.home)}</span>
                <span className="flex shrink-0 items-center gap-2 font-black tabular-nums">
                  <s className="text-xs font-normal text-muted-foreground">{fo(boostOdd(m.odds[0]))}</s>
                  <span className="text-gold">{fo(sel.odd)}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Tips() {
  const t = useT();
  const l = useL();
  const fo = useFo();
  const slip = useApp((s) => s.slip);
  return (
    <section id="tips" className="space-y-3 px-4">
      <h2 className="text-lg font-black uppercase">{t("Predictions / Tips")} <span className="text-xs font-medium normal-case text-muted-foreground">{t("Win only · 1 or 2")}</span></h2>
      {TIPS.map(({ m, pick, conf }) => {
        const sel = winnerSel(m.id, pick);
        if (!sel) return null;
        const on = slip.some((x) => x.key === sel.key);
        return (
          <div key={m.id} className={`${card} flex items-center gap-3 p-3`} style={{ contentVisibility: "auto", containIntrinsicSize: "0 76px" }}>
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-lg font-black text-primary-foreground">{pick}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{l.name(m.home)} vs {l.name(m.away)}</p>
              <p className="truncate text-xs text-muted-foreground">{l.toWin(pick === "1" ? m.home : m.away)} · {conf}% · <b className="text-primary">{fo(sel.odd)}</b></p>
            </div>
            <button type="button" aria-pressed={on} onClick={() => useApp.getState().toggleSel(sel)}
              className={cn("tap h-11 shrink-0 rounded-lg px-3 text-xs font-black", on ? "border border-primary text-primary" : "bg-primary text-primary-foreground")}>
              {on ? `✓ ${t("Added")}` : `+ ${t("Add to Bet Slip")}`}
            </button>
          </div>
        );
      })}
    </section>
  );
}

function Index() {
  const t = useT();
  const [sport, setSport] = useState<"football" | "basket">("football");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const favLeagues = useApp((s) => s.favLeagues);
  const favTeams = useApp((s) => s.favTeams);
  const { matches, real, error } = useFootball();
  const isFav = (m: (typeof MATCHES)[number]) => favLeagues.includes(m.league) || favTeams.includes(m.home) || favTeams.includes(m.away);
  const list = matches.filter((m) => m.sport === sport && !m.completed && (filter === "All" || m.day === filter.toLowerCase()));
  const pin = <T extends (typeof MATCHES)[number]>(a: T[]) => [...a.filter(isFav), ...a.filter((m) => !isFav(m))];
  const live = pin(list.filter((m) => m.day === "live"));
  const rest = pin(list.filter((m) => m.day !== "live"));
  const chip = "tap flex h-10 shrink-0 items-center gap-1.5 rounded-full border bg-card px-4 text-sm font-medium text-foreground/90";
  return (
    <div className="pb-36">
      <TopBar />
      <main className="space-y-4">
        <Hero />
        <Ticker />
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4">
          <button type="button" onClick={() => setSport("football")} aria-pressed={sport === "football"} className={cn(chip, sport === "football" && "border-primary bg-primary font-bold text-primary-foreground shadow-neon")}>⚽ {t("Football")}</button>
          <Link to="/live" className={chip}><span className="anim-live size-2.5 rounded-full bg-live" /> {t("Live")}</Link>
          <Link to="/virtuals" className={chip}>{t("Virtuals")}</Link>
          <Link to="/game/$id" params={{ id: "aviator" }} className={chip}><Plane className="size-4" /> {t("Aviator")}</Link>
          <Link to="/casino" className={chip}>{t("Casino")}</Link>
          <button type="button" onClick={() => setSport("basket")} aria-pressed={sport === "basket"} className={cn(chip, sport === "basket" && "border-primary bg-primary font-bold text-primary-foreground shadow-neon")}>🏀 {t("Basketball")}</button>
        </div>
        {error && <p role="status" className="mx-4 rounded-lg border border-gold/50 p-3 text-xs text-muted-foreground">{t("Live provider unavailable; showing saved fixtures.")}</p>}
        {sport === "football" && !real && <SuperBoost />}
        <div className="px-4"><Seg items={FILTERS} value={filter} onChange={setFilter} /></div>
        {live.length > 0 && (
          <section className="space-y-3 px-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black uppercase">{t("LIVE MATCHES")} <span className="text-muted-foreground">({live.length})</span></h2>
              <Link to="/live" className="flex h-10 items-center gap-1 text-sm text-primary">{t("See All")} <ChevronRight className="size-4" /></Link>
            </div>
            {live.map((m) => <MatchCard key={m.id} m={m} />)}
          </section>
        )}
        {rest.length > 0 && (
          <section className="space-y-3 px-4">
            <h2 className="text-lg font-black uppercase">{t("Upcoming")} <span className="text-muted-foreground">({rest.length})</span></h2>
            {rest.map((m) => <MatchCard key={m.id} m={m} />)}
          </section>
        )}
        {!live.length && !rest.length && <p className="px-4 py-8 text-center text-muted-foreground">{t("No matches for this filter.")}</p>}
        {sport === "football" && !real && <Tips />}
      </main>
    </div>
  );
}
