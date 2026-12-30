import { createFileRoute, notFound } from "@tanstack/react-router";
import { BackButton, Crest, FavStar, Page, card } from "@/components/app/ui";
import { MatchCard } from "@/components/app/MatchCard";
import { TEAMS, team } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { footballQueryOptions, useFootball } from "@/lib/football";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/club/$id")({
  loader: async ({ params, context }) => {
    const c = TEAMS.find((x) => x.id === params.id);
    if (!c) throw notFound();
    await context.queryClient.ensureQueryData(footballQueryOptions);
    return { name: c.name };
  },
  head: ({ loaderData }) =>
    seo(
      `${loaderData?.name ?? "Club"} Fixtures & Results`,
      `Real provider fixtures and final scores${loaderData ? ` for ${loaderData.name}` : ""}.`,
    ),
  component: ClubPage,
  notFoundComponent: () => (
    <div className="p-6 text-center">
      <p className="mb-4 text-muted-foreground">Club not found.</p>
      <BackButton />
    </div>
  ),
  errorComponent: () => (
    <div className="p-6 text-center">
      <p className="mb-4 text-muted-foreground">This club could not be loaded.</p>
      <BackButton />
    </div>
  ),
});

function ClubPage() {
  const { id } = Route.useParams();
  const t = useT();
  const c = team(id);
  const fav = useApp((s) => s.favTeams.includes(id));
  const { matches } = useFootball();
  const fixtures = matches.filter((m) => m.home === `ext:${c.name}` || m.away === `ext:${c.name}`);
  return (
    <Page title="Club Fixtures & Results">
      <section className={`${card} flex items-center gap-4 p-4`}>
        <Crest id={id} size={64} link={false} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-black">{c.name}</h2>
          <p className="text-xs text-muted-foreground">Official provider fixtures and scores</p>
        </div>
        <FavStar
          on={fav}
          label={`Favourite ${c.name}`}
          onClick={() => useApp.getState().toggleFav("favTeams", id)}
        />
      </section>
      <h2 className="text-sm font-bold uppercase text-muted-foreground">{t("Recent Results")}</h2>
      {fixtures.map((m) => (
        <MatchCard key={m.id} m={m} />
      ))}
      {!fixtures.length && (
        <p className={`${card} p-6 text-center text-sm text-muted-foreground`}>
          No real fixtures or results are available for this club.
        </p>
      )}
    </Page>
  );
}
