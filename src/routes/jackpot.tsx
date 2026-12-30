import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, btnGhost, btnGold, card } from "@/components/app/ui";
import { getMarkets, team, type Match } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { JACKPOT_ENTRY as ENTRY, JACKPOT_GAMES, JACKPOT_PRIZE } from "@/lib/rules";
import { placeOnlineBet } from "@/lib/online";
import { footballQueryOptions, useFootball } from "@/lib/football";
import { seo } from "@/lib/seo";
import { useApp, type Sel } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/jackpot")({
  loader: ({ context }) => context.queryClient.ensureQueryData(footballQueryOptions),
  head: () =>
    seo(
      "4-3-3 Super Jackpot 500,000 ETB",
      "Pick 1X2 for 11 real upcoming matches with a 100 ETB entry and compete for the 500,000 ETB Super Jackpot.",
    ),
  component: Jackpot,
  errorComponent: () => (
    <div className="p-6 text-center text-muted-foreground">
      Real jackpot fixtures could not be loaded.
    </div>
  ),
  notFoundComponent: () => (
    <div className="p-6 text-center text-muted-foreground">Jackpot fixtures are unavailable.</div>
  ),
});

const playable = (m: Match) =>
  !m.completed && m.day !== "live" && !!getMarkets(m).find((x) => x.key === "1x2")?.opts.length;

function Jackpot() {
  const t = useT();
  const { matches } = useFootball();
  const fixtures = matches
    .filter(playable)
    .sort((a, b) => a.commenceTime.localeCompare(b.commenceTime))
    .slice(0, JACKPOT_GAMES);
  const [picks, setPicks] = useState<Record<number, string>>({});
  const [placing, setPlacing] = useState(false);
  const n = Object.keys(picks).length;
  const enough = fixtures.length === JACKPOT_GAMES;
  const submit = async () => {
    const s = useApp.getState();
    const sels: Sel[] = fixtures.map((m, i) => {
      const pick = picks[i] ?? "1";
      const market = getMarkets(m).find((x) => x.key === "1x2")!;
      const option = market.opts.find((x) => x.pick === pick)!;
      return {
        ko: [m.day === "tomorrow" ? ("tomorrow" as const) : ("today" as const), m.time],
        key: `${m.id}|jackpot|${pick}`,
        matchId: m.id,
        title: `${team(m.home).name} vs ${team(m.away).name}`,
        market: "1x2",
        pick,
        label: `Jackpot pick: ${pick}`,
        odd: option.odd,
      };
    });
    setPlacing(true);
    const result = await placeOnlineBet({ stake: ENTRY, sels, kind: "jackpot" });
    setPlacing(false);
    if (result.error) return s.toast("error", result.error);
    setPicks({});
    s.toast(
      "info",
      "Jackpot entry submitted ✅",
      `${result.ticket ? `Ticket #${result.ticket.id} · ` : ""}It settles automatically from the official final scores.`,
    );
  };
  return (
    <Page title={t("Super Jackpot")}>
      <section className="rounded-2xl border border-gold bg-card-grad p-5 text-center shadow-gold">
        <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
          4-3-3 Super Jackpot
        </p>
        <p className="gold-text text-4xl font-black tabular-nums">
          {JACKPOT_PRIZE.toLocaleString("en-US")} ETB
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Predict all {JACKPOT_GAMES} real matches correctly · Entry {ENTRY} ETB
        </p>
      </section>
      {!enough && (
        <p role="status" className={`${card} p-5 text-center text-sm text-muted-foreground`}>
          Eleven real upcoming fixtures with 1X2 odds are needed before entries open.
        </p>
      )}
      {enough && (
        <button
          type="button"
          className={btnGhost + " w-full"}
          onClick={() =>
            setPicks(
              Object.fromEntries(
                fixtures.map((_, i) => [i, ["1", "X", "2"][Math.floor(Math.random() * 3)] ?? "1"]),
              ),
            )
          }
        >
          🎲 Lucky pick
        </button>
      )}
      {fixtures.map((m, i) => (
        <fieldset key={m.id} className={`${card} flex items-center gap-2 p-3`}>
          <legend className="sr-only">
            {team(m.home).name} vs {team(m.away).name}
          </legend>
          <span className="w-5 text-xs text-muted-foreground">{i + 1}</span>
          <span className="min-w-0 flex-1 text-sm font-semibold">
            <span className="block truncate">{team(m.home).name}</span>
            <span className="block truncate text-muted-foreground">
              {team(m.away).name} · {m.time}
            </span>
          </span>
          {["1", "X", "2"].map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={picks[i] === p}
              aria-label={`Match ${i + 1} pick ${p}`}
              onClick={() => setPicks((x) => ({ ...x, [i]: p }))}
              className={cn(
                "tap size-11 rounded-lg border text-sm font-black",
                picks[i] === p ? "border-gold bg-gold-grad text-gold-foreground" : "bg-surface",
              )}
            >
              {p}
            </button>
          ))}
        </fieldset>
      ))}
      <button
        type="button"
        disabled={!enough || n < JACKPOT_GAMES || placing}
        onClick={() => void submit()}
        className={btnGold + " sticky bottom-20 w-full"}
      >
        {placing
          ? t("Please wait…")
          : n < JACKPOT_GAMES
            ? `${n}/${JACKPOT_GAMES} picked`
            : `Submit entry · ${ENTRY} ETB`}
      </button>
    </Page>
  );
}
