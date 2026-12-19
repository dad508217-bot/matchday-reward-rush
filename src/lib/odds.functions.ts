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

function scoreFor(row: ScoreRow) {
  const home = Number(row.scores?.find((s) => s.name === row.home_team)?.score);
  const away = Number(row.scores?.find((s) => s.name === row.away_team)?.score);
  return Number.isFinite(home) && Number.isFinite(away) ? { home, away } : null;
}

function dayFor(commenceTime: string, now: Date) {
  const tomorrow = new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10);
  return new Date(commenceTime).toISOString().slice(0, 10) === tomorrow ? "tomorrow" as const : "today" as const;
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
    score: parsedScore ? { ...parsedScore, completed: score?.completed ?? false, minute: Math.max(1, Math.min(90, Math.floor((now.getTime() - started.getTime()) / 60_000))) } : null,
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
    score: { ...score, completed: row.completed, minute: Math.max(1, Math.min(90, Math.floor((now.getTime() - new Date(row.commence_time).getTime()) / 60_000))) },
    h2h: null,
    totals: [],
    btts: null,
  };
}

async function fetchOddsAndScores(sport: string, key: string) {
  const query = `apiKey=${encodeURIComponent(key)}`;
  const [oddsRaw, scoresRaw] = await Promise.all([
    getJson(`${API}/${sport}/odds?${query}&regions=eu,uk&markets=h2h,totals&oddsFormat=decimal&dateFormat=iso`),
    getJson(`${API}/${sport}/scores?${query}&daysFrom=3&dateFormat=iso`),
  ]);
  return { odds: oddsSchema.parse(oddsRaw), scores: scoresSchema.parse(scoresRaw) };
}

export const getFootballMatches = createServerFn({ method: "GET" }).handler(async (): Promise<FootballResponse> => {
  const key = process.env["THE_ODDS_API_KEY"];
  if (!key) return { matches: [], error: "The Odds API key is not configured.", updatedAt: new Date().toISOString(), settled: 0, settlementError: null };
  try {
    // Three competitions, one odds and one scores request each: six concurrent
    // outbound requests. The sequential database write is not another fetch.
    const groups = await Promise.all(SPORTS.map((sport) => fetchOddsAndScores(sport, key)));
    const now = new Date();
    const matches = groups.flatMap(({ odds, scores }, i) => {
      const byId = new Map(scores.map((s) => [s.id, s]));
      const withOdds = odds.map((row) => mergeMatch(row, byId.get(row.id), now));
      const known = new Set(odds.map((row) => row.id));
      const scoreOnly = scores.filter((row) => !known.has(row.id)).map((row) => scoreOnlyMatch(SPORTS[i]!, row, now)).filter((m): m is ApiFootballMatch => !!m);
      return [...withOdds, ...scoreOnly];
    });
    let settled = 0;
    let settlementError: string | null = null;
    try {
      const { syncFootballMatches } = await import("./football.server");
      settled = await syncFootballMatches(matches);
    } catch (error) {
      settlementError = "Automatic settlement is temporarily unavailable.";
      console.error("Football database sync failed", error);
    }
    return { matches, error: null, updatedAt: new Date().toISOString(), settled, settlementError };
  } catch (error) {
    console.error("The Odds API fetch failed", error);
    return { matches: [], error: "Live football data is temporarily unavailable.", updatedAt: new Date().toISOString(), settled: 0, settlementError: null };
  }
});

/** Called automatically by the app shell; the caller supplies no scores or IDs. */
export const settleFootballBets = createServerFn({ method: "GET" }).handler(async (): Promise<{ settled: number; error: string | null }> => {
  const key = process.env["THE_ODDS_API_KEY"];
  if (!key) return { settled: 0, error: "The Odds API key is not configured." };
  try {
    const groups = await Promise.all(SPORTS.map(async (sport) => {
      const query = `apiKey=${encodeURIComponent(key)}&daysFrom=3&dateFormat=iso`;
      return scoresSchema.parse(await getJson(`${API}/${sport}/scores?${query}`));
    }));
    const results = groups.flat().flatMap((row) => {
      const score = scoreFor(row);
      return row.completed && score ? [{ id: row.id, home_score: score.home, away_score: score.away, completed: true }] : [];
    });
    if (!results.length) return { settled: 0, error: null };
    const { syncFootballResults } = await import("./football.server");
    return { settled: await syncFootballResults(results), error: null };
  } catch (error) {
    console.error("Automatic football settlement failed", error);
    return { settled: 0, error: "Automatic settlement is temporarily unavailable." };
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
      const btts = marketsFor(event).btts;
      if (btts) {
        const { syncFootballBtts } = await import("./football.server");
        await syncFootballBtts(data.eventId, btts);
      }
      return { btts, error: null };
    } catch (error) {
      console.error("The Odds API event market fetch failed", error);
      return { btts: null, error: "GG/NG odds are temporarily unavailable." };
    }
  });
