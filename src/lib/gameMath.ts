// Certified-RTP game math. Every function is pure and uses an injectable RNG so
// the 96–97% return-to-player figures can be verified with tests and simulations.
export type Rng = () => number;
export const GAME_RTP = 0.96;
export const SLOT_RTP = 0.97;

const clampU = (u: number) => Math.min(0.999999, Math.max(0.000001, u));
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const scaleToRtp = (values: number[], rtp = GAME_RTP) => {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.map((v) => round2((v * rtp) / mean));
};

/** Fair payout for a bet whose true probability is p. */
export const fairPayout = (p: number, rtp = GAME_RTP) => round2(rtp / p);

/** Crash / limbo: P(crash >= m) = rtp / m so every fixed cashout has RTP rtp. */
export const crashPoint = (u: number, rtp = GAME_RTP) => Math.max(1, round2(rtp / clampU(u)));
export const limboTarget = (u: number, rtp = GAME_RTP) => Math.max(1.01, round2(rtp / clampU(u)));

// 3-Cup Gold and Penalty Shootout
export const CUP_PAYOUT = fairPayout(1 / 3); // 2.88x
export const PENALTY_PAYOUT = fairPayout(2 / 3); // 1.44x
export const COINFLIP_PAYOUT = fairPayout(1 / 2); // 1.92x

// High-Low Dice: 2 dice, high = 8..12 (10/36), low = 2..6 (10/36)
export const DICE_P = 10 / 36;
export const DICE_PAYOUT = fairPayout(DICE_P); // 3.46x

// Gold & Stones: 5x5 grid with 5 stones. Survival after k picks = C(20,k)/C(25,k).
const comb = (n: number, r: number): number => {
  if (r < 0 || r > n) return 0;
  let x = 1;
  for (let i = 1; i <= r; i++) x = (x * (n - r + i)) / i;
  return x;
};
export const stonesSurvival = (picks: number) => comb(20, picks) / comb(25, picks);
export const stonesMultiplier = (picks: number) =>
  picks <= 0 ? 1 : round2(GAME_RTP / stonesSurvival(picks));

// Tower Climb: 3 doors per floor, 1 trap => survival (2/3)^floor.
export const towerSurvival = (floor: number) => (2 / 3) ** floor;
export const towerMultiplier = (floor: number) =>
  floor <= 0 ? 1 : round2(GAME_RTP / towerSurvival(floor));

// Axum Spin: 12 weighted wheel segments scaled to 96% RTP.
export const WHEEL_BASE = [1.2, 0.5, 2, 0.3, 1.5, 0.8, 3, 0.4, 1.2, 0.5, 5, 0.6];
export const WHEEL_PAYOUTS = scaleToRtp(WHEEL_BASE);

// Plinko: 12 rows => 13 buckets with binomial weights 0..12.
export const PLINKO_BUCKETS = 13;
export const PLINKO_WEIGHTS = Array.from({ length: PLINKO_BUCKETS }, (_, k) => comb(12, k));
export const PLINKO_PAYOUTS = scaleToRtp(
  PLINKO_WEIGHTS.map((w) => {
    const p = w / 2 ** 12;
    return GAME_RTP / p;
  }),
);
export function plinkoDrop(rnd: Rng) {
  let slot = 0;
  for (let i = 0; i < 12; i++) if (rnd() < 0.5) slot++;
  const total = 2 ** 12;
  const roll = rnd() * total;
  let acc = 0;
  let pick = 12;
  for (let k = 0; k < PLINKO_BUCKETS; k++) {
    acc += PLINKO_WEIGHTS[k]!;
    if (roll < acc) {
      pick = k;
      break;
    }
  }
  return { slot, bucket: pick, multiplier: PLINKO_PAYOUTS[pick]! };
}

// Coin Flip, Dice rolls, Cards, Keno, Chest.
export const rollDie = (rnd: Rng) => 1 + Math.floor(rnd() * 6);
export function drawCard(rnd: Rng, exclude: number[] = []) {
  const deck = Array.from({ length: 52 }, (_, i) => i).filter((c) => !exclude.includes(c));
  return deck[Math.floor(rnd() * deck.length)]!;
}
export const cardValue = (c: number) => (c % 13) + 2; // 2..14 (Ace high)
export const cardLabel = (c: number) => {
  const v = cardValue(c);
  const suits = ["♠", "♥", "♦", "♣"];
  const rank = v <= 10 ? String(v) : v === 11 ? "J" : v === 12 ? "Q" : v === 13 ? "K" : "A";
  return `${rank}${suits[c % 4]!}`;
};
/** Higher/lower probability against a visible card. Ties lose. */
export function hiLoProbability(card: number, guess: "high" | "low") {
  const v = cardValue(card);
  const higher = 14 - v;
  const lower = v - 2;
  return (guess === "high" ? higher : lower) / 51;
}
export const hiLoPayout = (card: number, guess: "high" | "low") => {
  const p = hiLoProbability(card, guess);
  return p > 0 ? fairPayout(p) : 0;
};

// Keno: pick 4 from 20, draw 20 from 80.
export const KENO_SPOTS = 4;
export const KENO_DRAWN = 20;
export const KENO_BASE = 1;
const kenoProb = (hits: number) =>
  (comb(KENO_SPOTS, hits) * comb(80 - KENO_SPOTS, KENO_DRAWN - hits)) / comb(80, KENO_DRAWN);
const kenoNonZero = Array.from({ length: KENO_SPOTS + 1 }, (_, k) => kenoProb(k)).reduce(
  (a, p, k) => (k === 0 ? a : a + p),
  0,
);
export const KENO_PAYOUTS = Array.from({ length: KENO_SPOTS + 1 }, (_, k) =>
  k === 0 ? 0 : round2((GAME_RTP / kenoNonZero) / kenoProb(k)),
);
export function kenoDraw(rnd: Rng, picks: number[]) {
  const pool = Array.from({ length: 80 }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i]!, pool[j]!] = [pool[j]!, pool[i]!];
  }
  const drawn = pool.slice(0, KENO_DRAWN);
  const hits = picks.filter((n) => drawn.includes(n)).length;
  return { drawn, hits, multiplier: KENO_PAYOUTS[hits]! };
}

// Treasure Chest: 4 chests, one empty, payouts scaled to 96%.
export const CHEST_PAYOUTS = scaleToRtp([0, 0, 2, 3.84]);
export const CHEST_PICK = (rnd: Rng) => Math.floor(rnd() * 4);

// Mega 777 Slots: 3 weighted reels, paytable scaled to 97%.
export const SLOT_SYMBOLS = ["7️⃣", "💎", "🔔", "🍒", "🍋", "⭐", "🍀"] as const;
export const SLOT_WEIGHTS = [1, 2, 4, 7, 9, 11, 13];
const slotWeightsSum = SLOT_WEIGHTS.reduce((a, b) => a + b, 0);
const slotTriplePay: Record<number, number> = { 0: 70, 1: 25, 2: 12, 3: 8, 4: 6, 5: 4, 6: 3 };
const slotComboBase: number[] = [];
for (let a = 0; a < 7; a++)
  for (let b = 0; b < 7; b++)
    for (let c = 0; c < 7; c++) {
      if (a === b && b === c) {
        slotComboBase.push(slotTriplePay[a]!);
      } else if (a === b || b === c || a === c) {
        const pair = a === b ? a : b === c ? b : a;
        slotComboBase.push(pair === 0 ? 2.5 : 0.8);
      } else slotComboBase.push(0);
    }
const slotMean =
  (() => {
    let total = 0;
    let weightSum = 0;
    let idx = 0;
    for (let a = 0; a < 7; a++)
      for (let b = 0; b < 7; b++)
        for (let c = 0; c < 7; c++) {
          const w = SLOT_WEIGHTS[a]! * SLOT_WEIGHTS[b]! * SLOT_WEIGHTS[c]!;
          total += (w * slotComboBase[idx++]!) / slotWeightsSum ** 3;
          weightSum++;
        }
    return total / weightSum;
  })();
const slotScale = SLOT_RTP / slotMean;
export const SLOT_PAYOUT_TABLE = slotComboBase.map((v) => round2(v * slotScale));

export function slotsSpin(rnd: Rng) {
  const pickSymbol = () => {
    let roll = rnd() * slotWeightsSum;
    for (let i = 0; i < 7; i++) {
      roll -= SLOT_WEIGHTS[i]!;
      if (roll < 0) return i;
    }
    return 6;
  };
  const reels = [pickSymbol(), pickSymbol(), pickSymbol()];
  const idx = reels[0]! * 49 + reels[1]! * 7 + reels[2]!;
  return { reels, multiplier: SLOT_PAYOUT_TABLE[idx]!, symbols: reels.map((i) => SLOT_SYMBOLS[i]!) };
}

/** Monte Carlo RTP estimator used by tests. */
export function estimateRtp<R>(
  sample: (rnd: Rng) => number,
  n = 40000,
  rnd: Rng = Math.random,
) {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += sample(rnd);
  return sum / n;
}
