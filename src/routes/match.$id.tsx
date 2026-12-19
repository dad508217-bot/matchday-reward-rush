import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BackBar, BackButton, Crest, FavStar, Odd, Seg, btnPrimary, card, useFo } from "@/components/app/ui";
import { MARKET_TABS, getMarkets, league, liveOdds, match, matchTitle, scorerOpts, team, type Match, type Opt } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { mkSel } from "@/lib/sel";
import { footballMatches, footballQueryOptions, useFootball } from "@/lib/football";
import { getEventBtts } from "@/lib/odds.functions";
import { boostOdd } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp, type LiveState, type Sel } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/match/$id")({
  loader: async ({ params, context }) => {
    const data = await context.queryClient.ensureQueryData(footballQueryOptions);
    const m = footballMatches(data).find((x) => x.id === params.id) ?? match(params.id);
    if (!m) throw notFound();
    const event = m.external ? await getEventBtts({ data: { sportKey: m.league.slice(4), eventId: m.id } }) : null;
    return { title: matchTitle(m), btts: event?.btts ?? null };
  },
  head: ({ loaderData }) => seo(loaderData?.title ?? "Match", `All betting markets${loaderData ? ` for ${loaderData.title}` : ""}: 1X2, double chance, goals, corners, handicaps, correct score and Bet Builder.`),
  component: MatchPage,
  notFoundComponent: () => (
    <div className="p-6 text-center"><p className="mb-4 text-muted-foreground">Match not found.</p><BackButton /></div>
  ),
  errorComponent: () => (
    <div className="p-6 text-center"><p className="mb-4 text-muted-foreground">This match could not be loaded.</p><BackButton /></div>
  ),
});

function Pitch({ m, ls }: { m: Match; ls: LiveState }) {
  const [jit, setJit] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const id = setInterval(() => setJit({ x: Math.random() * 10 - 5, y: Math.random() * 50 - 25 }), 1300);
    return () => clearInterval(id);
  }, []);
  const dir = ls.side === "h" ? 1 : -1;
  const base = ls.ev === "GOAL!" ? 47 : ls.ev === "Corner" ? 46 : ls.ev === "Dangerous Attack" ? 32 : 8;
  const x = ls.status === "ft" ? 50 : 50 + dir * base + (ls.ev === "Possession" ? jit.x * 2 : jit.x * 0.4);
  const y = ls.status === "ft" ? 50 : ls.ev === "Corner" ? (jit.y > 0 ? 94 : 6) : ls.ev === "GOAL!" ? 50 : 50 + jit.y;
  const attacker = team(ls.side === "h" ? m.home : m.away).name;
  const poss = Math.round(100 / m.odds[0] / (1 / m.odds[0] + 1 / m.odds[2]) * 0.6 + 20);
  const shots = (k: number) => Math.round((ls.min / 9) * k + (k > 1 ? ls.hs : ls.as));
  return (
    <section aria-label="Live pitch tracker" className={`${card} overflow-hidden`}>
      <div className="bg-pitch relative aspect-[2/1] overflow-hidden">
        <div className="absolute inset-2 rounded-sm border-2 border-foreground/50" />
        <div className="absolute inset-y-2 left-1/2 w-0.5 -translate-x-1/2 bg-foreground/50" />
        <div className="absolute left-1/2 top-1/2 size-[22%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground/50" style={{ aspectRatio: "1" }} />
        <div className="absolute left-2 top-1/4 h-1/2 w-[14%] border-2 border-l-0 border-foreground/50" />
        <div className="absolute right-2 top-1/4 h-1/2 w-[14%] border-2 border-r-0 border-foreground/50" />
        <div className="absolute inset-y-0 w-1/3 bg-foreground/10 transition-[left] duration-1000" style={{ left: `${ls.side === "h" ? 62 : 5}%`, opacity: ls.ev === "Dangerous Attack" || ls.ev === "GOAL!" ? 1 : 0 }} />
        <div className="gpu absolute left-0 top-0 size-full transition-transform duration-1000 ease-in-out" style={{ transform: `translate3d(${x}%, ${y}%, 0)` }}>
          <span className="absolute -left-2 -top-2 block size-4 rounded-full bg-foreground shadow-neon" />
        </div>
        <p className={cn("absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-surface/85 px-3 py-1 text-xs font-bold", ls.ev === "GOAL!" ? "text-gold" : "text-primary")}>
          {ls.status === "ft" ? "Full Time" : `${ls.ev} · ${attacker}`}
        </p>
      </div>
      <dl className="grid grid-cols-3 divide-x text-center text-xs">
        {[["Possession", `${poss}%`, `${100 - poss}%`], ["Corners", Math.ceil(ls.cor * 0.55), Math.floor(ls.cor * 0.45)], ["Shots", shots(1.3), shots(0.9)]].map(([k, a, b]) => (
          <div key={String(k)} className="p-2">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-bold tabular-nums">{a} <span className="text-muted-foreground">·</span> {b}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

type Leg = Opt & { market: string; group: string };
function BetBuilder({ m }: { m: Match }) {
  const fo = useFo();
  const [legs, setLegs] = useState<Record<string, Leg>>({});
  const mk = getMarkets(m);
  const find = (key: string, title?: string) => mk.find((x) => x.key === key && (!title || x.title === title))?.opts ?? [];
  const groups: { name: string; market: string; opts: Opt[] }[] = [
    { name: "Match Winner", market: "1x2", opts: find("1x2") },
    { name: "Total Goals", market: "ou", opts: [...find("ou", "Total Goals 1.5").slice(0, 1), ...find("ou", "Total Goals 2.5"), ...find("ou", "Total Goals 3.5").slice(0, 1)] },
    { name: "Both Teams to Score", market: "btts", opts: find("btts") },
    { name: "Anytime Goalscorer", market: "sc", opts: scorerOpts(m) },
  ];
  const chosen = Object.values(legs);
  const combined = Math.max(1.01, Math.round(chosen.reduce((a, l) => a * l.odd, 1) * (chosen.length > 1 ? 0.92 : 1) * 100) / 100);
  const add = () => {
    const sel: Sel = {
      key: `${m.id}|bb|${chosen.map((l) => l.pick).join("+")}`, matchId: m.id, title: matchTitle(m), market: "bb", pick: "bb",
      label: `Bet Builder: ${chosen.map((l) => l.label).join(" + ")}`, odd: combined, legs: chosen.map((l) => ({ market: l.market, pick: l.pick, label: l.label })),
    };
    const s = useApp.getState();
    s.toggleSel(sel);
    s.toast("info", "Bet Builder added", `${chosen.length} legs @ ${combined.toFixed(2)}`);
    setLegs({});
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Combine markets from this match into one odd. Pick at least 2.</p>
      {groups.map((g) => (
        <fieldset key={g.name}>
          <legend className="mb-2 text-sm font-bold">{g.name}</legend>
          <div className="grid grid-cols-2 gap-2">
            {g.opts.map((o) => {
              const on = legs[g.name]?.pick === o.pick;
              return (
                <button key={o.pick} type="button" aria-pressed={on}
                  onClick={() => setLegs((p) => { const n = { ...p }; if (on) delete n[g.name]; else n[g.name] = { ...o, market: g.market, group: g.name }; return n; })}
                  className={cn("tap flex h-12 items-center justify-between gap-2 rounded-lg border px-3 text-sm", on ? "border-gold bg-gold/15" : "bg-surface")}>
                  <span className="truncate text-muted-foreground">{o.label}</span><b className="tabular-nums">{fo(o.odd)}</b>
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div className="sticky bottom-36 rounded-xl border border-gold/60 bg-popover p-3 shadow-gold">
        <div className="flex items-center justify-between text-sm">
          <span>{chosen.length} legs · Combined odd</span>
          <b className="text-xl text-gold tabular-nums" data-testid="bb-odd">{chosen.length ? fo(combined) : "—"}</b>
        </div>
        <button type="button" disabled={chosen.length < 2} onClick={add} className={btnPrimary + " mt-2 w-full"}>Add Bet Builder to slip</button>
      </div>
    </div>
  );
}

function MatchPage() {
  const { id } = Route.useParams();
  const t = useT();
  const { matches } = useFootball();
  const loaderData = Route.useLoaderData();
  const found = matches.find((x) => x.id === id) ?? match(id)!;
  const m: Match = found.external && loaderData.btts ? {
    ...found,
    realMarkets: [...(found.realMarkets ?? []), { key: "btts", tab: "GG/NG", title: "Both Teams to Score", opts: [
      { pick: "GG", label: "Yes (GG)", odd: boostOdd(loaderData.btts.yes) },
      { pick: "NG", label: "No (NG)", odd: boostOdd(loaderData.btts.no) },
    ] }],
  } : found;
  const ls = useApp((s) => s.live[id]);
  const favTeams = useApp((s) => s.favTeams);
  const tabs = m.external ? ["1X2", "Over/Under", "GG/NG"] : m.sport === "basket" ? ["1X2"] : [...MARKET_TABS, "Bet Builder"];
  const [tab, setTab] = useState("1X2");
  const markets = getMarkets(m, ls && !m.external && m.sport === "football" ? liveOdds(m, ls) : undefined).filter((x) => x.tab === tab);
  const ft = ls?.status === "ft";
  return (
    <div className="min-h-dvh pb-36">
      <BackBar title={league(m.league).name} />
      <main className="anim-page space-y-4 p-4">
        <section className={`${card} grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 p-4 text-center`}>
          {[m.home, m.away].map((tid, i) => (
            <div key={tid} className={cn("flex min-w-0 flex-col items-center gap-1", i === 1 && "order-3")}>
              <Crest id={tid} size={56} />
              <p className="w-full truncate text-sm font-bold">{team(tid).name}</p>
              <FavStar on={favTeams.includes(tid)} label={`Favourite ${team(tid).name}`} onClick={() => useApp.getState().toggleFav("favTeams", tid)} />
            </div>
          ))}
          <div className="order-2">
            {ls ? (
              <>
                <p className="text-3xl font-black tabular-nums text-primary">{ls.hs} - {ls.as}</p>
                <p className="mt-1 flex items-center justify-center gap-1.5 text-sm font-bold">
                  {!ft && <span className="anim-live size-2 rounded-full bg-live" />} {ft ? "FT" : m.external ? "LIVE" : `${ls.min}'`}
                </p>
              </>
            ) : (
              <>
                <p className="text-xl font-black">{m.time}</p>
                <p className="text-xs text-muted-foreground">{t(m.day === "today" ? "Today" : "Tomorrow")}</p>
              </>
            )}
          </div>
        </section>
        {ls && !m.external && m.sport === "football" && <Pitch m={m} ls={ls} />}
        <Seg items={tabs} value={tab} onChange={setTab} />
        {tab === "Bet Builder" ? <BetBuilder m={m} /> : !markets.length ? <p className={`${card} p-5 text-center text-sm text-muted-foreground`}>{t("No real-time odds are available for this market.")}</p> : markets.map((mk) => (
          <section key={mk.title} className={`${card} p-3`}>
            <h2 className="mb-2 text-sm font-bold">{mk.title}</h2>
            <div className={cn("grid gap-2", mk.key === "cs" ? "grid-cols-3" : mk.opts.length === 3 && mk.key === "1x2" ? "grid-cols-3" : mk.opts.length === 3 ? "grid-cols-1" : "grid-cols-2")}>
              {mk.opts.map((o) => (
                <div key={o.pick} className="flex min-w-0">
                  <Odd sel={mkSel(m, mk, o)} short={mk.key === "1x2" ? o.pick : o.label} disabled={ft} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
