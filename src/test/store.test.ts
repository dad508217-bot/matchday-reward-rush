import { describe, expect, it } from "vitest";
import { useApp } from "@/lib/store";

describe("online account storage", () => {
  it("drops balances, tickets and passwords saved by the old device-only app", () => {
    const merge = useApp.persist.getOptions().merge;
    expect(merge).toBeTypeOf("function");
    const merged = merge!(
      {
        lang: "am",
        balance: 12_500,
        freeBet: 50,
        user: { phone: "911223344", pin: "secret" },
        lastUser: { phone: "911223344", pin: "secret" },
        tickets: [{ id: "old-ticket" }],
        txs: [{ id: "old-transaction" }],
      } as never,
      useApp.getState(),
    );
    expect(merged.lang).toBe("am");
    expect(merged.balance).toBe(0);
    expect(merged.freeBet).toBe(0);
    expect(merged.user).toBeNull();
    expect(merged.tickets).toEqual([]);
    expect(merged.txs).toEqual([]);
    expect(merged).not.toHaveProperty("lastUser");
    expect(JSON.stringify(merged)).not.toContain("secret");
  });
});
