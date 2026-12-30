import { createClient } from "@supabase/supabase-js";
import type { ApiFootballMatch } from "./odds";

function adminClient() {
  const url = process.env["EXTERNAL_SUPABASE_URL"];
  const serviceKey = process.env["EXTERNAL_SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !serviceKey) throw new Error("Supabase service access is not configured");
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Server-only: provider data is stored with the service key, never by browsers. */
export async function syncFootballMatches(matches: ApiFootballMatch[]): Promise<number> {
  if (!matches.length) return 0;
  const rows = matches.map((m) => ({
    id: m.id,
    sport_key: m.sportKey,
    home_team: m.home,
    away_team: m.away,
    commence_time: m.commenceTime,
    home_score: m.score?.home ?? null,
    away_score: m.score?.away ?? null,
    completed: m.score?.completed ?? false,
    odds: { h2h: m.h2h, totals: m.totals, btts: m.btts },
  }));
  const { data, error } = await adminClient().rpc("sync_football_matches", { p_matches: rows });
  if (error) throw error;
  return Number(data ?? 0);
}

/** Refresh scores and settle open tickets without allowing caller-supplied scores. */
export async function syncFootballResults(
  results: {
    id: string;
    home_score: number;
    away_score: number;
    completed: boolean;
  }[],
): Promise<number> {
  if (!results.length) return 0;
  const { data, error } = await adminClient().rpc("sync_football_results", { p_results: results });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function syncFootballBtts(
  eventId: string,
  btts: { yes: number; no: number },
): Promise<void> {
  const { error } = await adminClient().rpc("sync_football_btts", {
    p_event_id: eventId,
    p_yes: btts.yes,
    p_no: btts.no,
  });
  if (error) throw error;
}
