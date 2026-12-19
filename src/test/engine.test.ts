import { afterEach, describe, expect, it, vi } from "vitest";
import { settleAll, tick } from "@/lib/engine";
import { useApp, type Ticket } from "@/lib/store";

afterEach(() => vi.restoreAllMocks());

describe("live match engine", () => {
  it("alerts a goal for a followed team and stays quiet otherwise", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.01); // home side, goal
    useApp.setState({ favTeams: [], favLeagues: [], tickets: [], toasts: [] });
    tick();
    expect(useApp.getState().toasts).toHaveLength(0);
    useApp.setState({ favTeams: ["liv"] });
    const before = useApp.getState().live["m2"]!.hs;
    tick();
    const s = useApp.getState();
    expect(s.live["m2"]!.hs).toBe(before + 1);
    expect(s.toasts.some((t) => t.kind === "goal" && t.title.includes("GOAL"))).toBe(true);
  });

  it("never settles an online ticket from the device clock", async () => {
    const live = useApp.getState().live;
    const m2 = { ...live["m2"]!, hs: 2, as: 0, status: "ft" as const, ftAt: Date.now() };
    const tk: Ticket = {
      id: "433-000002", dbId: "db-ticket", online: true, at: 0, kind: "sport", stake: 100, odds: 1.74, pct: 0, potential: 174, status: "open", payout: 0, free: false,
      sels: [{ key: "m2|1x2|1", matchId: "m2", title: "x", market: "1x2", pick: "1", label: "1X2: 1", odd: 1.74 }],
    };
    useApp.setState({ live: { ...live, m2 }, tickets: [tk], balance: 1000 });
    settleAll();
    await new Promise((r) => setTimeout(r, 5));
    expect(useApp.getState().tickets[0]!.status).toBe("open");
    expect(useApp.getState().balance).toBe(1000);
  });

  it("pays a local test ticket whose match finished with the pick winning", async () => {
    const live = useApp.getState().live;
    const m2 = { ...live["m2"]!, hs: 2, as: 0, status: "ft" as const, ftAt: Date.now() };
    const tk: Ticket = {
      id: "433-000001", at: 0, kind: "sport", stake: 100, odds: 1.74, pct: 0, potential: 174, status: "open", payout: 0, free: false,
      sels: [{ key: "m2|1x2|1", matchId: "m2", title: "x", market: "1x2", pick: "1", label: "1X2: 1", odd: 1.74 }],
    };
    useApp.setState({ live: { ...live, m2 }, tickets: [tk], balance: 1000 });
    settleAll();
    await new Promise((r) => setTimeout(r, 5));
    const s = useApp.getState();
    expect(s.tickets[0]!.status).toBe("won");
    expect(s.balance).toBe(1174);
  });
});
