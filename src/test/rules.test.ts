import { describe, expect, it } from "vitest";
import {
  betStakeError,
  bonusPct,
  boostOdd,
  clampStake,
  depositError,
  withdrawError,
  PROMO_CODES,
  validPhone,
} from "@/lib/rules";
import { judge } from "@/lib/data";

describe("4-3-3 BET rules", () => {
  it("raises every odd by exactly 0.02", () => {
    expect(boostOdd(1.7)).toBe(1.72);
    expect(boostOdd(3.2)).toBe(3.22);
  });
  it("gives the multi-bet bonus tiers", () => {
    expect(bonusPct(2)).toBe(0);
    expect(bonusPct(3)).toBe(10);
    expect(bonusPct(5)).toBe(25);
    expect(bonusPct(10)).toBe(100);
  });
  it("rejects a stake above the real balance and accepts one equal to it", () => {
    expect(betStakeError(101, 100, "sport")).toBe("Insufficient balance. Please deposit.");
    expect(betStakeError(100, 100, "sport")).toBeNull();
    expect(betStakeError(100, 100, "jackpot")).toBeNull();
  });
  it("rejects simulated virtual betting", () => {
    expect(betStakeError(50, 1000, "virtual")).toBe("Simulated virtual betting has been removed");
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
  it("settles supported real markets from the official final score", () => {
    const r = { hs: 2, as: 1, cor: 0, scorers: [] };
    expect(judge("1x2", "1", r)).toBe(true);
    expect(judge("1x2", "X", r)).toBe(false);
    expect(judge("ou", "O2.5", r)).toBe(true);
    expect(judge("ou", "U2.5", r)).toBe(false);
    expect(judge("btts", "GG", r)).toBe(true);
    expect(judge("btts", "NG", r)).toBe(false);
    expect(judge("cs", "2-1", r)).toBe(false);
  });
});

describe("Super Jackpot", () => {
  it("costs 100 ETB for 11 real matches with a 500,000 ETB prize", async () => {
    const r = await import("@/lib/rules");
    expect(r.JACKPOT_ENTRY).toBe(100);
    expect(r.JACKPOT_GAMES).toBe(11);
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
  it("requires a Supabase password of at least 6 characters", async () => {
    const { validPassword } = await import("@/lib/rules");
    expect(validPassword("12345")).toBe(false);
    expect(validPassword("123456")).toBe(true);
    expect(validPassword("abcdef")).toBe(true);
  });
});
