import { z } from "zod";
import type { ApiFootballMatch } from "./odds";
const SPORTS = ["soccer_epl", "soccer_spain_la_liga", "soccer_uefa_champs_league"] as const;
const API = "https://api.the-odds-api.com/v4/sports";

const outcomeSchema = z.object({
  name: z.string(),
  price: z.number(),
  point: z.number().optional(),
});
const marketSchema = z.object({ key: z.string(), outcomes: z.array(outcomeSchema) });
const oddsSchema = z.array(
  z.object({
    id: z.string(),
    sport_key: z.string(),
    home_team: z.string(),
    away_team: z.string(),
    commence_time: z.string(),
    bookmakers: z
      .array(z.object({ key: z.string(), title: z.string(), markets: z.array(marketSchema) }))
      .default([]),
  }),
);
const scoresSchema = z.array(
  z.object({
    id: z.string(),
    commence_time: z.string(),
    completed: z.boolean(),
    home_team: z.string(),
    away_team: z.string(),
    scores: z.array(z.object({ name: z.string(), score: z.string() })).nullable(),
  }),
);

type OddsRow = z.infer<typeof oddsSchema>[number];
type ScoreRow = z.infer<typeof scoresSchema>[number];

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(12_000),
  });
  const text = await response.text();
  if (!response.ok) {
    console.error("The Odds API rejected a request", response.status);
    throw new Error(`Provider request failed (${response.status})`);
  }
  return JSON.parse(text);
}

function price(markets: z.infer<typeof marketSchema>[], key: string, name: string, point?: number) {
  const market = markets.find((m) => m.key === key);
  const outcome = market?.outcomes.find(
    (o) => o.name === name && (point === undefined || o.point === point),
  );
  return outcome?.price ?? null;
}

function marketsFor(row: OddsRow) {
  const bookmakers = [...row.bookmakers].sort((a, b) =>
    a.key === "pinnacle" ? -1 : b.key === "pinnacle" ? 1 : a.title.localeCompare(b.title),
  );
  const forMarket = (key: string) =>
    bookmakers.find((b) => b.markets.some((m) => m.key === key))?.markets ?? [];
  const h2hMarkets = forMarket("h2h");
  const totalMarkets = forMarket("totals");
  const bttsMarkets = forMarket("btts");
  const home = price(h2hMarkets, "h2h", row.home_team);
  const draw = price(h2hMarkets, "h2h", "Draw");
  const away = price(h2hMarkets, "h2h", row.away_team);
  const h2h: [number, number, number] | null =
    home !== null && draw !== null && away !== null ? [home, draw, away] : null;
  const lines = [
    ...new Set(
      totalMarkets
        .filter((m) => m.key === "totals")
        .flatMap((m) => m.outcomes.map((o) => o.point))
        .filter((x): x is number => typeof x === "number"),
    ),
  ].sort((a, b) => a - b);
  const totals = lines.flatMap((line) => {
    const over = price(totalMarkets, "totals", "Over", line);
    const under = price(totalMarkets, "totals", "Under", line);
    return over !== null && under !== null ? [{ line, over, under }] : [];
  });
  const yes = price(bttsMarkets, "btts", "Yes");
  const no = price(bttsMarkets, "btts", "No");
  return { h2h, totals, btts: yes !== null && no !== null ? { yes, no } : null };
}

function scoreFor(row: ScoreRow) {
  const home = Number(row.scores?.find((s) => s.name === row.home_team)?.score);
  const away = Number(row.scores?.find((s) => s.name === row.away_team)?.score);
  return Number.isFinite(home) && Number.isFinite(away) ? { home, away } : null;
}

function dayFor(commenceTime: string, now: Date) {
  const tomorrow = new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10);
  return new Date(commenceTime).toISOString().slice(0, 10) === tomorrow
    ? ("tomorrow" as const)
    : ("today" as const);
}

function mergeMatch(row: OddsRow, score: ScoreRow | undefined, now: Date): ApiFootballMatch {
  const started = new Date(row.commence_time);
  const parsedScore = score ? scoreFor(score) : null;
  const live = !!score && !score.completed && started.getTime() <= now.getTime();
  return {
    id: row.id,
    sportKey: row.sport_key,
    home: row.home_team,
    away: row.away_team,
    commenceTime: row.commence_time,
    day: live || score?.completed ? "live" : dayFor(row.commence_time, now),
    time: started.toISOString().slice(11, 16),
    score: parsedScore
      ? {
          ...parsedScore,
          completed: score?.completed ?? false,
          minute: Math.max(
            1,
            Math.min(90, Math.floor((now.getTime() - started.getTime()) / 60_000)),
          ),
        }
      : null,
    ...marketsFor(row),
  };
}

function scoreOnlyMatch(sportKey: string, row: ScoreRow, now: Date): ApiFootballMatch | null {
  const score = scoreFor(row);
  if (!score) return null;
  return {
    id: row.id,
    sportKey,
    home: row.home_team,
    away: row.away_team,
    commenceTime: row.commence_time,
    day: "live",
    time: new Date(row.commence_time).toISOString().slice(11, 16),
    score: {
      ...score,
      completed: row.completed,
      minute: Math.max(
        1,
        Math.min(90, Math.floor((now.getTime() - new Date(row.commence_time).getTime()) / 60_000)),
      ),
    },
    h2h: null,
    totals: [],
    btts: null,
  };
}

async function fetchOddsAndScores(sport: string, key: string) {
  const query = `apiKey=${encodeURIComponent(key)}`;
  const [oddsRaw, scoresRaw] = await Promise.all([
    getJson(
      `${API}/${sport}/odds?${query}&regions=eu,uk&markets=h2h,totals&oddsFormat=decimal&dateFormat=iso`,
    ),
    getJson(`${API}/${sport}/scores?${query}&daysFrom=3&dateFormat=iso`),
  ]);
  return { odds: oddsSchema.parse(oddsRaw), scores: scoresSchema.parse(scoresRaw) };
}

export async function fetchProviderMatches(key: string): Promise<ApiFootballMatch[]> {
  const groups = await Promise.all(SPORTS.map((sport) => fetchOddsAndScores(sport, key)));
  const now = new Date();
  return groups.flatMap(({ odds, scores }, i) => {
    const byId = new Map(scores.map((s) => [s.id, s]));
    const known = new Set(odds.map((row) => row.id));
    return [
      ...odds.map((row) => mergeMatch(row, byId.get(row.id), now)),
      ...scores
        .filter((row) => !known.has(row.id))
        .map((row) => scoreOnlyMatch(SPORTS[i]!, row, now))
        .filter((m): m is ApiFootballMatch => !!m),
    ];
  });
}
