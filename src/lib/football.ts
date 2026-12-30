import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import type { Match } from "./data";
import { apiFootballToMatch, boostApiMatch } from "./odds";
import { getFootballMatches } from "./odds.functions";
import { useApp, type LiveState } from "./store";

export const footballQueryOptions = queryOptions({
  queryKey: ["football", "the-odds-api"],
  queryFn: () => getFootballMatches(),
  staleTime: 30_000,
  refetchInterval: 60_000,
});

export function footballMatches(data: {
  matches: Parameters<typeof apiFootballToMatch>[0][];
}): Match[] {
  return data.matches.map((m) => apiFootballToMatch(boostApiMatch(m)));
}

/** Real provider fixtures only. No simulated or saved matches are substituted. */
export function useFootball() {
  const { data } = useSuspenseQuery(footballQueryOptions);
  const real = useMemo(() => footballMatches(data), [data]);
  useEffect(() => {
    const scores = Object.fromEntries(
      real.flatMap((m) => {
        const raw = data.matches.find((x) => x.id === m.id)?.score;
        if (!raw) return [];
        const state: LiveState = {
          hs: raw.home,
          as: raw.away,
          cor: 0,
          scorers: [],
          min: raw.minute,
          status: raw.completed ? "ft" : "live",
          ev: raw.completed ? "Full Time" : "Live score",
          side: "h",
          ftAt: 0,
        };
        return [[m.id, state]];
      }),
    );
    useApp.setState((s) => ({ live: scores }));
  }, [data, real]);
  return { matches: real, real: real.length > 0, error: data.error, updatedAt: data.updatedAt };
}
