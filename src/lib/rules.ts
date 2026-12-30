// Business rules of 4-3-3 BET. Pure functions so they can be tested.
export const ODDS_BOOST = 0.02;
export const DEPOSIT_MIN = 100;
export const DEPOSIT_MAX = 10_000;
export const WITHDRAW_MIN = 500;
export const WITHDRAW_MAX = 250_000;
export const GAME_MIN = 10;
export const GAME_MAX = 5_000;
export const AGENT_FEE = 30_000;
export const REFERRAL_BONUS = 500;
export const JACKPOT_PRIZE = 500_000;
export const JACKPOT_ENTRY = 100;
export const JACKPOT_GAMES = 11;
export const TELEGRAM_GROUP = "https://t.me/433betting";
export const TELEGRAM_CHANNEL = "https://t.me/433bet_official";
/** Official accounts players send deposits to. */
export const RECEIVING_ACCOUNTS = [
  { method: "Telebirr", bank: "Telebirr", number: "0913949113", name: "Kalab Alelegn" },
  { method: "Telebirr", bank: "Telebirr", number: "0961997818", name: "Tizita Tesema" },
  {
    method: "CBE",
    bank: "Commercial Bank of Ethiopia (CBE)",
    number: "1000547830974",
    name: "Kalab Alelegn",
  },
  {
    method: "Bank of Abyssinia",
    bank: "Bank of Abyssinia",
    number: "144898238",
    name: "Kalab Alelegn",
  },
] as const;
export const PASSWORD_MIN = 6;
export const PAYMENT_METHODS = ["Telebirr", "CBE", "Bank of Abyssinia"] as const;
export const METHODS = ["Telebirr", "CBE Birr", "Chapa", "Amole", "M-Pesa"] as const;
export const PROMO_CODES: Record<string, number> = { "433WIN": 50, BUNA25: 25, SELAM10: 10 };

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Every match odd in the app is raised by exactly +0.02. */
export const boostOdd = (o: number) => r2(o + ODDS_BOOST);

/** Multi-bet win bonus percent by number of selections. */
export function bonusPct(n: number) {
  if (n >= 10) return 100;
  if (n >= 7) return 50;
  if (n >= 5) return 25;
  if (n >= 3) return 10;
  return 0;
}

export function slipTotals(stake: number, odds: number[]) {
  const total = r2(odds.reduce((a, b) => a * b, 1));
  const pct = bonusPct(odds.length);
  const base = r2(stake * total);
  const bonus = r2(Math.max(0, base - stake) * (pct / 100));
  return { total, pct, bonus, potential: r2(base + bonus) };
}

export function betStakeError(
  stake: number,
  balance: number,
  kind: "sport" | "virtual" | "jackpot",
  free = false,
): string | null {
  if (kind === "virtual") return "Simulated virtual betting has been removed";
  if (kind === "jackpot" && stake !== JACKPOT_ENTRY)
    return `Jackpot entry is exactly ${JACKPOT_ENTRY} ETB`;
  if (kind !== "jackpot" && (!Number.isFinite(stake) || stake < 10))
    return "Minimum stake is 10 ETB";
  if (!free && stake > balance) return "Insufficient balance. Please deposit.";
  return null;
}

export function depositError(amount: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Enter an amount";
  if (amount < DEPOSIT_MIN) return `Minimum deposit is ${DEPOSIT_MIN} ETB`;
  if (amount > DEPOSIT_MAX) return `Maximum deposit is ${DEPOSIT_MAX.toLocaleString("en-US")} ETB`;
  return null;
}

export function withdrawError(amount: number, balance: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Enter an amount";
  if (amount < WITHDRAW_MIN) return `Minimum withdrawal is ${WITHDRAW_MIN} ETB`;
  if (amount > WITHDRAW_MAX)
    return `Maximum withdrawal is ${WITHDRAW_MAX.toLocaleString("en-US")} ETB`;
  if (amount > balance) return "Insufficient balance";
  return null;
}

export const clampStake = (n: number) =>
  Math.min(GAME_MAX, Math.max(GAME_MIN, Math.round(n) || GAME_MIN));

export const validPhone = (p: string) => /^[79]\d{8}$/.test(p);
/** Phone check for any country: Ethiopia keeps its 9-digit rule, others take 6-12 digits. */
export const validIntlPhone = (code: string, p: string) =>
  code === "251" ? validPhone(p) : /^\d{6,12}$/.test(p);
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e.trim());
export const validPassword = (p: string) => p.length >= PASSWORD_MIN;
/** Account id kept for a phone sign-in: Ethiopian numbers stay as their 9 digits. */
export const accountId = (code: string, phone: string) =>
  code === "251" ? phone : `+${code} ${phone}`;
/** How an account id is shown: older accounts hold only the 9 Ethiopian digits. */
export const userLabel = (id: string) => (/^\d{9}$/.test(id) ? `+251 ${id}` : id);

export const fmt = (n: number) =>
  n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Decimal odd to a simple fraction, e.g. 1.72 -> 18/25. */
export function toFraction(odd: number) {
  const x = odd - 1;
  let best = [1, 1] as [number, number];
  let err = Infinity;
  for (let d = 1; d <= 25; d++) {
    const n = Math.max(1, Math.round(x * d));
    const e = Math.abs(n / d - x);
    if (e < err - 1e-9) {
      err = e;
      best = [n, d];
    }
  }
  return `${best[0]}/${best[1]}`;
}

export const vipTier = (points: number) => {
  const tiers = [
    { name: "Bronze", min: 0 },
    { name: "Silver", min: 1000 },
    { name: "Gold", min: 5000 },
    { name: "Diamond", min: 20000 },
  ];
  let i = 0;
  tiers.forEach((t, k) => {
    if (points >= t.min) i = k;
  });
  const cur = tiers[i]!;
  const next = tiers[i + 1];
  const progress = next ? (points - cur.min) / (next.min - cur.min) : 1;
  return {
    tiers,
    index: i,
    name: cur.name,
    next: next?.name ?? null,
    nextAt: next?.min ?? cur.min,
    progress,
  };
};
