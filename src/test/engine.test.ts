import { describe, expect, it } from "vitest";
import { useApp, type Ticket } from "@/lib/store";

describe("real online ticket safety", () => {
  it("starts without simulated live scores", () => {
    expect(useApp.getState().live).toEqual({});
  });

  it("never credits an online ticket through the device cash-out function", () => {
    const ticket: Ticket = {
      id: "433-000001",
      dbId: "db-ticket",
      online: true,
      at: 0,
      kind: "sport",
      stake: 100,
      odds: 1.74,
      pct: 0,
      potential: 174,
      status: "open",
      payout: 0,
      free: false,
      sels: [
        {
          key: "real|1x2|1",
          matchId: "real",
          title: "A vs B",
          market: "1x2",
          pick: "1",
          label: "Home",
          odd: 1.74,
          res: "won",
        },
      ],
    };
    useApp.setState({ tickets: [ticket], balance: 1000 });
    useApp.getState().cashOut(ticket.id);
    expect(useApp.getState().balance).toBe(1000);
    expect(useApp.getState().tickets[0]?.status).toBe("open");
    useApp.setState({ tickets: [], balance: 0 });
  });
});
