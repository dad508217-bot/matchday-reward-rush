import { Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { getMarkets, league, liveOdds, team, type Match } from "@/lib/data";
import { mkSel } from "@/lib/sel";
import { useApp } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { Crest, FavStar, Odd, card } from "./ui";

export function MatchCard({ m }: { m: Match }) {
  const ls = useApp((s) => s.live[m.id]);
  const fav = useApp((s) => s.favLeagues.includes(m.league));
  const t = useT();
  const mk = getMarkets(m, ls && m.sport === "football" ? liveOdds(m, ls) : undefined)[0]!;
  const ft = ls?.status === "ft";
  return (
    <article className={`${card} overflow-hidden`} style={{ contentVisibility: "auto", containIntrinsicSize: "0 190px" }}>
      <div className="flex items-center gap-2 border-b py-1 pl-3 pr-1 text-sm text-muted-foreground">
        <Trophy className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{league(m.league).name}</span>
        {ls ? (
          <span className={ft ? "font-bold" : "font-bold text-primary"}>{ft ? "FT" : `${ls.min}'`}</span>
        ) : (
          <span>{m.time} {t(m.day === "today" ? "Today" : "Tomorrow")}</span>
        )}
        <FavStar on={fav} label={`Favourite ${league(m.league).name}`} onClick={() => useApp.getState().toggleFav("favLeagues", m.league)} />
      </div>
      <div className="flex items-center gap-2 px-3 pt-3">
        <Crest id={m.home} />
        <Link to="/match/$id" params={{ id: m.id }} className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 py-1 font-semibold">
          <span className="truncate">{team(m.home).name}</span>
          {ls ? (
            <span className="rounded-md bg-surface px-2 py-0.5 text-base font-black tabular-nums text-primary">{ls.hs} - {ls.as}</span>
          ) : (
            <span className="text-xs font-bold text-muted-foreground">VS</span>
          )}
          <span className="truncate text-right">{team(m.away).name}</span>
        </Link>
        <Crest id={m.away} />
      </div>
      <div className="flex gap-2 p-3">
        {mk.opts.map((o) => (
          <Odd key={o.pick} sel={mkSel(m, mk, o)} short={o.pick} disabled={ft} />
        ))}
      </div>
    </article>
  );
}
