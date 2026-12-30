import { describe, expect, it, vi } from "vitest";
import { readFootballCache } from "@/lib/football-cache.server";

const snapshot = { matches: [], updatedAt: "2026-12-20T04:00:00Z" };
describe("shared two-hour football cache", () => {
  it("serves saved data without any provider calls while the database denies refresh", async () => {
    const fetch = vi.fn();
    const complete = vi.fn();
    const result = await readFootballCache({
      claim: async () => ({ token: null, snapshot }),
      fetch,
      complete,
    });
    expect(result.updatedAt).toBe(snapshot.updatedAt);
    expect(fetch).not.toHaveBeenCalled();
    expect(complete).not.toHaveBeenCalled();
  });
  it("fetches and persists only for the owner of the database claim", async () => {
    const fetch = vi.fn(async () => []);
    const complete = vi.fn(async () => ({ ...snapshot, settled: 2 }));
    const result = await readFootballCache({
      claim: async () => ({ token: "claim", snapshot: null }),
      fetch,
      complete,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledWith("claim", []);
    expect(result.settled).toBe(2);
  });
  it("fails closed without spending credits when Supabase is unavailable", async () => {
    const fetch = vi.fn();
    const result = await readFootballCache({
      claim: async () => {
        throw new Error("offline");
      },
      fetch,
      complete: vi.fn(),
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(result.error).not.toBeNull();
  });
  it("keeps the previous snapshot and does not retry an exhausted provider", async () => {
    const fetch = vi.fn(async () => {
      throw new Error("quota");
    });
    const complete = vi.fn();
    const result = await readFootballCache({
      claim: async () => ({ token: "claim", snapshot }),
      fetch,
      complete,
    });
    expect(result.updatedAt).toBe(snapshot.updatedAt);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(complete).not.toHaveBeenCalled();
  });
  it("allows only the database claim winner to fetch during simultaneous reads", async () => {
    let claimed = false;
    const claim = async () => {
      const token = claimed ? null : "winner";
      claimed = true;
      return { token, snapshot };
    };
    const fetch = vi.fn(async () => []);
    const complete = vi.fn(async () => ({ ...snapshot, settled: 0 }));
    await Promise.all(
      Array.from({ length: 10 }, () => readFootballCache({ claim, fetch, complete })),
    );
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
