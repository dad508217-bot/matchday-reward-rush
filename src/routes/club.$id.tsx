import { createFileRoute, notFound } from "@tanstack/react-router";
import { BackButton, Crest, FavStar, Page, card } from "@/components/app/ui";
import { TEAMS, clubHistory, team } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/club/$id")({
  loader: ({ params }) => {
    const c = TEAMS.find((x) => x.id === params.id);
    if (!c) throw notFound();
    return { name: c.name };
  },
  head: ({ loaderData }) => seo(`${loaderData?.name ?? "Club"} History`, `Past results, goalscorers, substitutions and cards${loaderData ? ` for ${loaderData.name}` : ""}.`),
  component: ClubPage,
  notFoundComponent: () => <div className="p-6 text-center"><p className="mb-4 text-muted-foreground">Club not found.</p><BackButton /></div>,
  errorComponent: () => <div className="p-6 text-center"><p className="mb-4 text-muted-foreground">This club could not be loaded.</p><BackButton /></div>,
});

function ClubPage() {
  const { id } = Route.useParams();
  const t = useT();
  const c = team(id);
  const fav = useApp((s) => s.favTeams.includes(id));
  const hist = clubHistory(id);
  return (
    <Page title="Club & Match History">
      <section className={`${card} flex items-center gap-4 p-4`}>
        <Crest id={id} size={64} link={false} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-black">{c.name}</h2>
          <p className="flex gap-1 text-sm">
            {hist.map((h, i) => {
              const r = h.gf > h.ga ? "W" : h.gf === h.ga ? "D" : "L";
              return <span key={i} className={cn("grid size-6 place-items-center rounded text-xs font-black", r === "W" ? "bg-primary text-primary-foreground" : r === "D" ? "bg-secondary" : "bg-destructive text-destructive-foreground")}>{r}</span>;
            })}
          </p>
        </div>
        <FavStar on={fav} label={`Favourite ${c.name}`} onClick={() => useApp.getState().toggleFav("favTeams", id)} />
      </section>
      <h2 className="text-sm font-bold uppercase text-muted-foreground">{t("Recent Results")}</h2>
      {hist.map((h, i) => (
        <article key={i} className={`${card} p-3`}>
          <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{h.homeGame ? "Home" : "Away"}</span><span>{h.date}</span></div>
          <p className="mt-1 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 font-bold">
            <span className="truncate">{c.name}</span>
            <span className="rounded bg-surface px-2 py-0.5 tabular-nums text-primary">{h.gf} - {h.ga}</span>
            <span className="truncate text-right">{h.opp.name}</span>
          </p>
          <div className="mt-2 space-y-1 border-t pt-2 text-xs">
            <p><b>⚽ {t("Goals")}:</b> {h.goals.length ? h.goals.map((g) => `${g.player} ${g.min}'${g.own ? "" : ` (${h.opp.short})`}`).join(", ") : "—"}</p>
            <p><b>🔁 {t("Substitutions")}:</b> {h.subs.length ? h.subs.map((s) => `${s.min}' ↑${s.on} ↓${s.off}`).join(", ") : "—"}</p>
            <p><b>🟨 {t("Cards")}:</b> {h.cards.map((k) => `${k.red ? "🟥" : "🟨"} ${k.player} ${k.min}'`).join(", ")}</p>
          </div>
        </article>
      ))}
    </Page>
  );
}
