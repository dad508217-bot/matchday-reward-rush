import { createFileRoute, notFound } from "@tanstack/react-router";
import { Arcade } from "@/components/app/games/Arcade";
import { GAMES } from "@/lib/data";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/game/$id")({
  loader: ({ params }) => {
    const g = GAMES.find((x) => x.id === params.id);
    if (!g) throw notFound();
    return { name: g.name, id: g.id };
  },
  head: ({ loaderData }) =>
    seo(loaderData?.name ?? "Game", "Play luxury Ethiopian mini-games in ETB with 96–97% RTP."),
  component: GamePage,
});

function GamePage() {
  const { id } = Route.useParams();
  const game = GAMES.find((x) => x.id === id);
  if (!game) throw notFound();
  return <Arcade id={game.id} name={game.name} emoji={game.emoji} />;
}
