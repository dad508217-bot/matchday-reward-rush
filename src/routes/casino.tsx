import { Link, createFileRoute } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { useState } from "react";
import { TopBar } from "@/components/app/Shell";
import { Seg } from "@/components/app/ui";
import { GAMES, type GameKind } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/casino")({
  head: () =>
    seo(
      "Games Lobby",
      "Play 15 luxury mini-games in ETB — Buna Bonus, 3-Cup Gold, Penalty Shootout, Gold & Stones, Axum Spin, Plinko, Crash and more.",
    ),
  component: Casino,
});


const TABS = ["Lobby", "Slots", "Casino", "Favourites ⭐"] as const;

function Casino() {
  const t = useT();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Lobby");
  const fav = useApp((s) => s.favGames);
  const list = GAMES.filter(
    (g) => tab === "Lobby" || (tab === "Favourites ⭐" ? fav.includes(g.id) : g.cat === tab),
  );
  return (
    <div className="pb-36">
      <TopBar />
      <main className="space-y-4 p-4">
        <Seg items={TABS} value={tab} onChange={setTab} />
        {!list.length && (
          <p className="py-10 text-center text-muted-foreground">
            Tap ⭐ on a game to add it to your favourites.
          </p>
        )}
        <div className="grid grid-cols-3 gap-2.5">
          {list.map((g, i) => (
            <div key={g.id} className="relative">
              <Link
                to="/game/$id"
                params={{ id: g.id }}
                className="tap block overflow-hidden rounded-xl border bg-card"
              >
                <span className="game-tile grid aspect-[4/5] w-full place-items-center">
                  <span className="text-5xl drop-shadow-[0_0_14px_rgba(245,197,66,.65)]">{g.emoji}</span>
                  <span className="absolute right-1 top-6 rounded-full bg-black/45 px-1.5 py-0.5 text-[9px] font-black text-primary">{g.rtp}% RTP</span>
                </span>
                <span className="block px-1.5 pb-1.5 pt-1">
                  <span className="block truncate text-xs font-bold">{g.name}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">
                    {g.provider}
                  </span>
                </span>
              </Link>
              {g.hot && (
                <span className="pointer-events-none absolute left-1 top-1 rounded-full bg-live px-1.5 py-0.5 text-[10px] font-black">
                  🔥 {t("Hot")}
                </span>
              )}
              <button
                type="button"
                aria-label={`Favourite ${g.name}`}
                aria-pressed={fav.includes(g.id)}
                onClick={() => useApp.getState().toggleFav("favGames", g.id)}
                className="tap absolute right-0 top-0 grid size-9 place-items-center rounded-full"
              >
                <Star
                  className={cn(
                    "size-4 drop-shadow",
                    fav.includes(g.id) ? "fill-gold text-gold" : "text-foreground",
                  )}
                />
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
