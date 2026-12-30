import { createFileRoute, notFound } from "@tanstack/react-router";
import { Crash } from "@/components/app/games/Crash";
import { Bingo, Cups, Slots } from "@/components/app/games/Mini";
import { BackButton } from "@/components/app/ui";
import { GAMES } from "@/lib/data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/game/$id")({
  loader: ({ params }) => {
    const g = GAMES.find((x) => x.id === params.id);
    if (!g) throw notFound();
    return { name: g.name };
  },
  head: ({ loaderData }) =>
    seo(
      loaderData?.name ?? "Game",
      `Play ${loaderData?.name ?? "games"} full screen on 4-3-3 BET with stakes from 10 to 5,000 ETB.`,
    ),
  component: GamePage,
  notFoundComponent: () => (
    <div className="p-6 text-center">
      <p className="mb-4 text-muted-foreground">Game not found.</p>
      <BackButton />
    </div>
  ),
  errorComponent: () => (
    <div className="p-6 text-center">
      <p className="mb-4 text-muted-foreground">This game could not be loaded.</p>
      <BackButton />
    </div>
  ),
});

function GamePage() {
  const { id } = Route.useParams();
  const g = GAMES.find((x) => x.id === id)!;
  if (g.id === "cups") return <Cups title={g.name} />;
  if (g.id === "bingo") return <Bingo title={g.name} />;
  if (g.id === "slots") return <Slots title={g.name} />;
  return <Crash key={g.id} kind={g.id} title={g.name} />;
}
