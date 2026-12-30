import { createClient } from "@supabase/supabase-js";
import type { ApiFootballMatch, FootballResponse } from "./odds";
import { fetchProviderMatches } from "./odds-provider.server";

type Snapshot = { matches: ApiFootballMatch[]; updatedAt: string };
type Claim = { token: string | null; snapshot: Snapshot | null };
type CacheIO = {
  claim: () => Promise<Claim>;
  fetch: () => Promise<ApiFootballMatch[]>;
  complete: (token: string, matches: ApiFootballMatch[]) => Promise<Snapshot & { settled: number }>;
};

/** The database, not a browser clock or Worker memory, decides when to fetch. */
export async function readFootballCache(io: CacheIO): Promise<FootballResponse> {
  let previous: Snapshot | null = null;
  try {
    const claim = await io.claim();
    previous = claim.snapshot;
    if (!claim.token) {
      return {
        matches: previous?.matches ?? [],
        updatedAt: previous?.updatedAt ?? "",
        settled: 0,
        error: previous ? null : "Football data is awaiting its next refresh.",
        settlementError: null,
      };
    }
    const saved = await io.complete(claim.token, await io.fetch());
    return { ...saved, error: null, settlementError: null };
  } catch {
    // Never bypass unavailable storage with a direct provider request. A failed
    // attempt keeps the two-hour reservation, including when the quota is empty.
    return {
      matches: previous?.matches ?? [],
      updatedAt: previous?.updatedAt ?? "",
      settled: 0,
      error: "Football refresh is temporarily unavailable; saved data is shown when available.",
      settlementError: "Automatic settlement is awaiting the next successful refresh.",
    };
  }
}

export async function getStoredFootball(): Promise<FootballResponse> {
  return readFootballCache({
    claim: async () => {
      const { data, error } = await cacheClient().rpc("claim_football_refresh");
      if (error) throw error;
      return data as Claim;
    },
    fetch: async () => {
      const key = process.env["THE_ODDS_API_KEY"];
      if (!key) throw new Error("The Odds API key is not configured");
      return fetchProviderMatches(key);
    },
    complete: async (token, matches) => {
      const { data, error } = await cacheClient().rpc("complete_football_refresh", {
        p_token: token,
        p_matches: matches,
        p_rows: matches.map((m) => ({
          id: m.id,
          sport_key: m.sportKey,
          home_team: m.home,
          away_team: m.away,
          commence_time: m.commenceTime,
          home_score: m.score?.home ?? null,
          away_score: m.score?.away ?? null,
          completed: m.score?.completed ?? false,
          odds: { h2h: m.h2h, totals: m.totals, btts: m.btts },
        })),
      });
      if (error) throw error;
      return data as Snapshot & { settled: number };
    },
  });
}

function cacheClient() {
  const url = process.env["EXTERNAL_SUPABASE_URL"];
  const key = process.env["EXTERNAL_SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) throw new Error("Supabase server access is not configured");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
