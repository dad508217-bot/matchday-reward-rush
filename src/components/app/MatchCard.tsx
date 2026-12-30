import { Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { getMarkets, league, type Match } from "@/lib/data";
import { mkSel } from "@/lib/sel";
import { useApp } from "@/lib/store";
import { useL } from "@/lib/i18n";
import { Crest, FavStar, Odd, card } from "./ui";

export function MatchCard({ m }: { m: Match }) {
  const ls = useApp((s) => s.live[m.id]);
  const fav = useApp((s) => s.favLeagues.includes(m.league));
  const l = useL();
  const mk = getMarkets(m).find((x) => x.key === "1x2");
  const ft = m.completed || ls?.status === "ft";
  return (
    <article
      className={`${card} overflow-hidden`}
      style={{ contentVisibility: "auto", containIntrinsicSize: "0 190px" }}
    >
      <div className="flex items-center gap-2 border-b py-1 pl-3 pr-1 text-sm text-muted-foreground">
        <Trophy className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{league(m.league).name}</span>
        {ls ? (
          <span className={ft ? "font-bold" : "font-bold text-primary"}>
            {ft ? "FT" : m.external ? "LIVE" : `${ls.min}'`}
          </span>
        ) : (
          <span className="shrink-0">{l.ko(m.day, m.time)}</span>
        )}
        <FavStar
          on={fav}
          label={`Favourite ${league(m.league).name}`}
          onClick={() => useApp.getState().toggleFav("favLeagues", m.league)}
        />
      </div>
      <div className="flex items-center gap-2 px-3 pt-3">
        <Crest id={m.home} />
        <Link
          to="/match/$id"
          params={{ id: m.id }}
          className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 py-1 font-semibold"
        >
          <span className="truncate">{l.name(m.home)}</span>
          {ls ? (
            <span className="rounded-md bg-surface px-2 py-0.5 text-base font-black tabular-nums text-primary">
              {ls.hs} - {ls.as}
            </span>
          ) : (
            <span className="text-xs font-bold text-muted-foreground">VS</span>
          )}
          <span className="truncate text-right">{l.name(m.away)}</span>
        </Link>
        <Crest id={m.away} />
      </div>
      <div className="flex gap-2 p-3">
        {mk?.opts.map((o) => (
          <Odd key={o.pick} sel={mkSel(m, mk, o)} short={o.pick} disabled={ft} />
        ))}
        {!mk && (
          <p className="w-full text-center text-xs text-muted-foreground">
            Odds unavailable for this match
          </p>
        )}
      </div>
    </article>
  );
}
