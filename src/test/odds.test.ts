import { describe, expect, it } from "vitest";
import { team } from "@/lib/data";
import { apiFootballToMatch, boostApiMatch, type ApiFootballMatch } from "@/lib/odds";

const fixture: ApiFootballMatch = {
  id: "provider-match-1",
  sportKey: "soccer_epl",
  home: "Arsenal",
  away: "Chelsea",
  commenceTime: "2026-12-19T18:00:00Z",
  day: "today",
  time: "18:00",
  score: null,
  h2h: [1.8, 3.5, 4.2],
  totals: [{ line: 2.5, over: 1.9, under: 1.95 }],
  btts: { yes: 1.75, no: 2.05 },
};

describe("The Odds API adapter", () => {
  it("keeps real 1X2, totals and both-teams-to-score prices with the owner's +0.02 rule", () => {
    const match = apiFootballToMatch(boostApiMatch(fixture));
    expect(match.external).toBe(true);
    expect(match.realMarkets?.map((m) => m.key)).toEqual(["1x2", "ou", "btts"]);
    expect(match.realMarkets?.[0]?.opts.map((o) => o.odd)).toEqual([1.82, 3.52, 4.22]);
    expect(match.realMarkets?.[1]?.opts.map((o) => o.odd)).toEqual([1.92, 1.97]);
    expect(match.realMarkets?.[2]?.opts.map((o) => o.odd)).toEqual([1.77, 2.07]);
  });

  it("uses provider club names instead of substituting an unrelated built-in club", () => {
    expect(team("ext:FC Test United").name).toBe("FC Test United");
    const match = apiFootballToMatch(fixture);
    expect(match.home).toBe("ext:Arsenal");
    expect(match.away).toBe("ext:Chelsea");
  });
});
