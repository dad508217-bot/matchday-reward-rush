import type { Market, Match } from "./data";

export type ApiScore = { home: number; away: number; completed: boolean; minute: number };

export type ApiFootballMatch = {
  id: string;
  sportKey: string;
  home: string;
  away: string;
  commenceTime: string;
  day: "live" | "today" | "tomorrow";
  time: string;
  score: ApiScore | null;
  h2h: [number, number, number] | null;
  totals: { line: number; over: number; under: number }[];
  btts: { yes: number; no: number } | null;
};

export type FootballResponse = {
  matches: ApiFootballMatch[];
  error: string | null;
  updatedAt: string;
  settled: number;
  settlementError: string | null;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Convert the provider DTO to the app's existing match and market shape. */
export function apiFootballToMatch(m: ApiFootballMatch): Match {
  const home = `ext:${m.home}`;
  const away = `ext:${m.away}`;
  const markets: Market[] = [];
  if (m.h2h) {
    markets.push({
      key: "1x2",
      tab: "1X2",
      title: "Match Result (1X2)",
      opts: [
        { pick: "1", label: m.home, odd: m.h2h[0] },
        { pick: "X", label: "Draw", odd: m.h2h[1] },
        { pick: "2", label: m.away, odd: m.h2h[2] },
      ],
    });
  }
  for (const total of m.totals) {
    markets.push({
      key: "ou",
      tab: "Over/Under",
      title: `Total Goals ${total.line}`,
      opts: [
        { pick: `O${total.line}`, label: `Over ${total.line}`, odd: total.over },
        { pick: `U${total.line}`, label: `Under ${total.line}`, odd: total.under },
      ],
    });
  }
  if (m.btts) {
    markets.push({
      key: "btts",
      tab: "GG/NG",
      title: "Both Teams to Score",
      opts: [
        { pick: "GG", label: "Yes (GG)", odd: m.btts.yes },
        { pick: "NG", label: "No (NG)", odd: m.btts.no },
      ],
    });
  }
  return {
    id: m.id,
    sport: "football",
    league: `api:${m.sportKey}`,
    home,
    away,
    day: m.day,
    time: m.time,
    odds: m.h2h ?? [0, 0, 0],
    external: true,
    completed: m.score?.completed ?? false,
    commenceTime: m.commenceTime,
    realMarkets: markets,
  };
}

/** Keep the app's +0.02 display rule without altering the provider response. */
export function boostApiMatch(m: ApiFootballMatch): ApiFootballMatch {
  return {
    ...m,
    h2h: m.h2h ? [r2(m.h2h[0] + 0.02), r2(m.h2h[1] + 0.02), r2(m.h2h[2] + 0.02)] : null,
    totals: m.totals.map((x) => ({ ...x, over: r2(x.over + 0.02), under: r2(x.under + 0.02) })),
    btts: m.btts ? { yes: r2(m.btts.yes + 0.02), no: r2(m.btts.no + 0.02) } : null,
  };
}
