import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { FootballResponse } from "./odds";

export const getFootballMatches = createServerFn({ method: "GET" }).handler(
  async (): Promise<FootballResponse> => {
    const { getStoredFootball } = await import("./football-cache.server");
    return getStoredFootball();
  },
);

/** Settlement shares the two-hour provider refresh; it never fetches scores separately. */
export const settleFootballBets = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ settled: number; error: string | null }> => {
    const { getStoredFootball } = await import("./football-cache.server");
    const result = await getStoredFootball();
    return { settled: result.settled, error: result.settlementError ?? result.error };
  },
);

/** Match details must not bypass the shared provider budget. */
export const getEventBtts = createServerFn({ method: "GET" })
  .inputValidator((data) =>
    z
      .object({
        sportKey: z.string().regex(/^soccer_[a-z0-9_]+$/),
        eventId: z.string().min(1).max(100),
      })
      .parse(data),
  )
  .handler(
    async ({
      data,
    }): Promise<{ btts: { yes: number; no: number } | null; error: string | null }> => {
      const { getStoredFootball } = await import("./football-cache.server");
      const result = await getStoredFootball();
      const match = result.matches.find(
        (m) => m.id === data.eventId && m.sportKey === data.sportKey,
      );
      return { btts: match?.btts ?? null, error: result.error };
    },
  );
