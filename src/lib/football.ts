import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { MATCHES, type Match } from "./data";
import { apiFootballToMatch, boostApiMatch } from "./odds";
import { getFootballMatches } from "./odds.functions";
import { useApp, type LiveState } from "./store";

export const footballQueryOptions = queryOptions({
  queryKey: ["football", "the-odds-api"],
  queryFn: () => getFootballMatches(),
  staleTime: 30_000,
  refetchInterval: 60_000,
});

export function footballMatches(data: { matches: Parameters<typeof apiFootballToMatch>[0][] }): Match[] {
  return data.matches.map((m) => apiFootballToMatch(boostApiMatch(m)));
}

/** Real fixtures when the provider succeeds; the original fixtures only as an offline fallback. */
export function useFootball() {
  const { data } = useSuspenseQuery(footballQueryOptions);
  const real = useMemo(() => footballMatches(data), [data]);
  useEffect(() => {
    if (!real.length) return;
    const scores = Object.fromEntries(real.flatMap((m) => {
      const raw = data.matches.find((x) => x.id === m.id)?.score;
      if (!raw && m.day !== "live") return [];
      const state: LiveState = {
        hs: raw?.home ?? 0,
        as: raw?.away ?? 0,
        cor: 0,
        scorers: [],
        min: raw?.minute ?? 1,
        status: raw?.completed ? "ft" : "live",
        ev: raw?.completed ? "Full Time" : "Live score",
        side: "h",
        ftAt: 0,
      };
      return [[m.id, state]];
    }));
    useApp.setState((s) => ({ live: { ...s.live, ...scores } }));
  }, [data, real]);
  return { matches: real.length ? real : MATCHES, real: real.length > 0, error: data.error, updatedAt: data.updatedAt };
}
