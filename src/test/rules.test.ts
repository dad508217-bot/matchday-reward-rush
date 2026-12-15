import { describe, expect, it } from "vitest";
import { bonusPct, boostOdd, clampStake, depositError, withdrawError, PROMO_CODES, validPhone } from "@/lib/rules";
import { MATCHES, getMarkets, judge } from "@/lib/data";

describe("4-3-3 BET rules", () => {
  it("raises every odd by exactly 0.02", () => {
    expect(boostOdd(1.7)).toBe(1.72);
    expect(boostOdd(3.2)).toBe(3.22);
    const m = MATCHES.find((x) => x.id === "m5")!;
    expect(getMarkets(m)[0]!.opts.map((o) => o.odd)).toEqual([1.87, 3.42, 4.12]);
  });
  it("gives the multi-bet bonus tiers", () => {
    expect(bonusPct(2)).toBe(0);
    expect(bonusPct(3)).toBe(10);
    expect(bonusPct(5)).toBe(25);
    expect(bonusPct(10)).toBe(100);
  });
  it("limits deposits to 100 - 10,000 ETB", () => {
    expect(depositError(99)).not.toBeNull();
    expect(depositError(100)).toBeNull();
    expect(depositError(10_000)).toBeNull();
    expect(depositError(10_001)).not.toBeNull();
  });
  it("limits withdrawals to 500 - 250,000 ETB", () => {
    expect(withdrawError(499, 1_000_000)).not.toBeNull();
    expect(withdrawError(500, 1_000_000)).toBeNull();
    expect(withdrawError(250_000, 1_000_000)).toBeNull();
    expect(withdrawError(250_001, 1_000_000)).not.toBeNull();
    expect(withdrawError(600, 550)).not.toBeNull();
  });
  it("keeps game stakes between 10 and 5,000 ETB", () => {
    expect(clampStake(1)).toBe(10);
    expect(clampStake(9000)).toBe(5000);
    expect(clampStake(250)).toBe(250);
  });
  it("accepts the 433WIN promo code and +251 9/7 numbers", () => {
    expect(PROMO_CODES["433WIN"]).toBeGreaterThan(0);
    expect(validPhone("911223344")).toBe(true);
    expect(validPhone("711223344")).toBe(true);
    expect(validPhone("811223344")).toBe(false);
  });
  it("settles markets from the final score", () => {
    const r = { hs: 2, as: 1, cor: 11, scorers: ["A"] };
    expect(judge("1x2", "1", r)).toBe(true);
    expect(judge("dc", "X2", r)).toBe(false);
    expect(judge("ou", "O2.5", r)).toBe(true);
    expect(judge("btts", "NG", r)).toBe(false);
    expect(judge("cs", "2-1", r)).toBe(true);
    expect(judge("ah", "H-1.5", r)).toBe(false);
    expect(judge("cor", "U9.5", r)).toBe(false);
  });
});

describe("Super Jackpot", () => {
  it("costs 100 ETB for 11 matches with a 500,000 ETB prize", async () => {
    const r = await import("@/lib/rules");
    const d = await import("@/lib/data");
    expect(r.JACKPOT_ENTRY).toBe(100);
    expect(r.JACKPOT_GAMES).toBe(11);
    expect(d.JACKPOT_MATCHES).toHaveLength(11);
    expect(r.JACKPOT_PRIZE).toBe(500_000);
  });
});

describe("Sign-in", () => {
  it("keeps Ethiopian numbers as 9 digits and adds the code for other countries", async () => {
    const { accountId, validIntlPhone, validEmail } = await import("@/lib/rules");
    expect(accountId("251", "911223344")).toBe("911223344");
    expect(accountId("1", "2025550123")).toBe("+1 2025550123");
    expect(validIntlPhone("251", "811223344")).toBe(false);
    expect(validIntlPhone("44", "7400123456")).toBe(true);
    expect(validEmail("abebe@gmail.com")).toBe(true);
    expect(validEmail("abebe@gmail")).toBe(false);
  });
  it("asks a new account for 6+ characters and a known account for its saved password", async () => {
    const { passwordError } = await import("@/lib/rules");
    expect(passwordError("12345", null)).toBe("Password must be at least 6 characters");
    expect(passwordError("123456", null)).toBeNull();
    expect(passwordError("1234", "1234")).toBeNull();
    expect(passwordError("abcdef", "1234")).toBe("Wrong password for this account");
  });
});

