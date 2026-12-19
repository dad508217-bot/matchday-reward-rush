import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ApiFootballMatch, FootballResponse } from "./odds";

const SPORTS = ["soccer_epl", "soccer_spain_la_liga", "soccer_uefa_champs_league"] as const;
const API = "https://api.the-odds-api.com/v4/sports";

const outcomeSchema = z.object({ name: z.string(), price: z.number(), point: z.number().optional() });
const marketSchema = z.object({ key: z.string(), outcomes: z.array(outcomeSchema) });
const oddsSchema = z.array(z.object({
  id: z.string(),
  sport_key: z.string(),
  home_team: z.string(),
  away_team: z.string(),
  commence_time: z.string(),
  bookmakers: z.array(z.object({ key: z.string(), title: z.string(), markets: z.array(marketSchema) })).default([]),
}));
const scoresSchema = z.array(z.object({
  id: z.string(),
  commence_time: z.string(),
  completed: z.boolean(),
  home_team: z.string(),
  away_team: z.string(),
  scores: z.array(z.object({ name: z.string(), score: z.string() })).nullable(),
}));

type OddsRow = z.infer<typeof oddsSchema>[number];
type ScoreRow = z.infer<typeof scoresSchema>[number];

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(12_000) });
  const text = await response.text();
  if (!response.ok) {
    // Provider diagnostics stay on the server; the URL (and its key) is never logged.
    console.error("The Odds API rejected a request", response.status, text.slice(0, 500));
    throw new Error(`Provider request failed (${response.status})`);
  }
  return JSON.parse(text);
}

function price(markets: z.infer<typeof marketSchema>[], key: string, name: string, point?: number) {
  const market = markets.find((m) => m.key === key);
  const outcome = market?.outcomes.find((o) => o.name === name && (point === undefined || o.point === point));
  return outcome?.price ?? null;
}

function marketsFor(row: OddsRow) {
  const bookmakers = [...row.bookmakers].sort((a, b) => (a.key === "pinnacle" ? -1 : b.key === "pinnacle" ? 1 : a.title.localeCompare(b.title)));
  // A bookmaker can offer totals without h2h (or vice versa). Pick each real
  // market independently instead of letting its first market hide the others.
  const forMarket = (key: string) => bookmakers.find((b) => b.markets.some((m) => m.key === key))?.markets ?? [];
  const h2hMarkets = forMarket("h2h");
  const totalMarkets = forMarket("totals");
  const bttsMarkets = forMarket("btts");
  const home = price(h2hMarkets, "h2h", row.home_team);
  const draw = price(h2hMarkets, "h2h", "Draw");
  const away = price(h2hMarkets, "h2h", row.away_team);
  const h2h: [number, number, number] | null = home !== null && draw !== null && away !== null ? [home, draw, away] : null;
  const lines = [...new Set(totalMarkets.filter((m) => m.key === "totals").flatMap((m) => m.outcomes.map((o) => o.point)).filter((x): x is number => typeof x === "number"))].sort((a, b) => a - b);
  const totals = lines.flatMap((line) => {
    const over = price(totalMarkets, "totals", "Over", line);
    const under = price(totalMarkets, "totals", "Under", line);
    return over !== null && under !== null ? [{ line, over, under }] : [];
  });
  const yes = price(bttsMarkets, "btts", "Yes");
  const no = price(bttsMarkets, "btts", "No");
  return { h2h, totals, btts: yes !== null && no !== null ? { yes, no } : null };
}

function mergeMatch(row: OddsRow, score: ScoreRow | undefined, now: Date): ApiFootballMatch {
  const started = new Date(row.commence_time);
  const tomorrow = new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10);
  const matchDate = started.toISOString().slice(0, 10);
  const homeScore = Number(score?.scores?.find((s) => s.name === row.home_team)?.score);
  const awayScore = Number(score?.scores?.find((s) => s.name === row.away_team)?.score);
  const hasScore = Number.isFinite(homeScore) && Number.isFinite(awayScore);
  const live = !!score && !score.completed && started.getTime() <= now.getTime();
  return {
    id: row.id,
    sportKey: row.sport_key,
    home: row.home_team,
    away: row.away_team,
    commenceTime: row.commence_time,
    day: live || score?.completed ? "live" : matchDate === tomorrow ? "tomorrow" : "today",
    time: started.toISOString().slice(11, 16),
    score: hasScore ? { home: homeScore, away: awayScore, completed: score?.completed ?? false, minute: Math.max(1, Math.min(90, Math.floor((now.getTime() - started.getTime()) / 60_000))) } : null,
    ...marketsFor(row),
  };
}

export const getFootballMatches = createServerFn({ method: "GET" }).handler(async (): Promise<FootballResponse> => {
  const key = process.env["THE_ODDS_API_KEY"];
  if (!key) return { matches: [], error: "The Odds API key is not configured.", updatedAt: new Date().toISOString() };
  try {
    // Three competitions, one odds and one scores request each: six concurrent
    // outbound requests, the worker's per-invocation maximum.
    const groups = await Promise.all(SPORTS.map(async (sport) => {
      const query = `apiKey=${encodeURIComponent(key)}`;
      const [oddsRaw, scoresRaw] = await Promise.all([
        getJson(`${API}/${sport}/odds?${query}&regions=eu,uk&markets=h2h,totals&oddsFormat=decimal&dateFormat=iso`),
        getJson(`${API}/${sport}/scores?${query}&daysFrom=3&dateFormat=iso`),
      ]);
      const odds = oddsSchema.parse(oddsRaw);
      const scores = scoresSchema.parse(scoresRaw);
      const byId = new Map(scores.map((s) => [s.id, s]));
      const now = new Date();
      return odds.map((row) => mergeMatch(row, byId.get(row.id), now));
    }));
    return { matches: groups.flat(), error: null, updatedAt: new Date().toISOString() };
  } catch (error) {
    console.error("The Odds API fetch failed", error);
    return { matches: [], error: "Live football data is temporarily unavailable.", updatedAt: new Date().toISOString() };
  }
});

export const getEventBtts = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ sportKey: z.string().regex(/^soccer_[a-z0-9_]+$/), eventId: z.string().min(1).max(100) }).parse(data))
  .handler(async ({ data }): Promise<{ btts: { yes: number; no: number } | null; error: string | null }> => {
    const key = process.env["THE_ODDS_API_KEY"];
    if (!key) return { btts: null, error: "The Odds API key is not configured." };
    try {
      const query = `apiKey=${encodeURIComponent(key)}&regions=eu,uk&markets=btts&oddsFormat=decimal&dateFormat=iso`;
      const raw = await getJson(`${API}/${data.sportKey}/events/${encodeURIComponent(data.eventId)}/odds?${query}`);
      const event = oddsSchema.element.parse(raw);
      return { btts: marketsFor(event).btts, error: null };
    } catch (error) {
      console.error("The Odds API event market fetch failed", error);
      return { btts: null, error: "GG/NG odds are temporarily unavailable." };
    }
  });
