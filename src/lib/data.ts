import { boostOdd } from "./rules";

export type Team = { id: string; name: string; short: string; c1: string; c2: string; players: string[] };
const T = (id: string, name: string, short: string, c1: string, c2: string, players: string): Team => ({
  id, name, short, c1, c2, players: players.split(","),
});

// Crest colours are club data, not theme colours.
export const TEAMS: Team[] = [
  T("rma", "Real Madrid", "RMA", "#f5f5f5", "#c9a227", "Vinicius,Bellingham,Mbappe,Valverde,Rodrygo"),
  T("mci", "Manchester City", "MCI", "#6cabdd", "#1c2c5b", "Haaland,Foden,Rodri,Doku,Silva"),
  T("ars", "Arsenal", "ARS", "#ef0107", "#ffffff", "Saka,Odegaard,Rice,Havertz,Martinelli"),
  T("che", "Chelsea", "CHE", "#034694", "#ffffff", "Palmer,Jackson,Fernandez,Neto,Caicedo"),
  T("liv", "Liverpool", "LIV", "#c8102e", "#00b2a9", "Salah,Gakpo,Szoboszlai,Diaz,Mac Allister"),
  T("mun", "Manchester United", "MUN", "#da291c", "#fbe122", "Fernandes,Hojlund,Garnacho,Mainoo,Amad"),
  T("bar", "Barcelona", "BAR", "#a50044", "#004d98", "Yamal,Lewandowski,Raphinha,Pedri,Olmo"),
  T("atm", "Atletico Madrid", "ATM", "#cb3524", "#272e61", "Griezmann,Alvarez,Llorente,Koke,Sorloth"),
  T("bay", "Bayern Munich", "BAY", "#dc052d", "#0066b2", "Kane,Musiala,Olise,Kimmich,Sane"),
  T("psg", "Paris SG", "PSG", "#004170", "#da291c", "Dembele,Barcola,Vitinha,Hakimi,Doue"),
  T("int", "Inter", "INT", "#0068a8", "#111111", "Martinez,Thuram,Barella,Dimarco,Calhanoglu"),
  T("juv", "Juventus", "JUV", "#111111", "#ffffff", "Vlahovic,Yildiz,Locatelli,Conceicao,Koopmeiners"),
  T("tot", "Tottenham", "TOT", "#ffffff", "#132257", "Son,Maddison,Solanke,Kulusevski,Johnson"),
  T("new", "Newcastle", "NEW", "#241f20", "#ffffff", "Isak,Gordon,Guimaraes,Barnes,Joelinton"),
  T("avl", "Aston Villa", "AVL", "#670e36", "#95bfe5", "Watkins,Rogers,McGinn,Tielemans,Bailey"),
  T("mil", "AC Milan", "MIL", "#fb090b", "#111111", "Leao,Pulisic,Reijnders,Morata,Hernandez"),
  T("dor", "Dortmund", "BVB", "#fde100", "#111111", "Guirassy,Brandt,Adeyemi,Gittens,Sabitzer"),
  T("nap", "Napoli", "NAP", "#12a0d7", "#ffffff", "Lukaku,Kvaratskhelia,McTominay,Politano,Anguissa"),
  T("stg", "Saint George", "STG", "#f6c400", "#b5121b", "Abel Yalew,Getaneh Kebede,Hayder Sherefa,Amanuel G.,Natnael Zeleke"),
  T("ecf", "Ethiopian Coffee", "BUN", "#5a2d0c", "#f1c40f", "Abubeker Nasser,Mesud Mohammed,Tafesse Solomon,Amanuel Yohannes,Robel Teklemichael"),
  T("fas", "Fasil Kenema", "FAS", "#c8102e", "#ffffff", "Mujib Kassim,Surafel Dagnachew,Shemeket Gugsa,Bezabeh Meleyo,Okiki Afolabi"),
  T("bdk", "Bahir Dar Kenema", "BDK", "#0b6fb8", "#ffffff", "Fuad Fereja,Chirotaw Lakew,Aliaze Yimer,Habtamu Tadesse,Mesfin Tafesse"),
  T("hdy", "Hadiya Hossana", "HDY", "#0a8f3c", "#ffffff", "Bereket Desta,Dawa Hotessa,Samuel Yohannes,Tsegaye Berhanu,Efrem Zekarias"),
  T("sid", "Sidama Coffee", "SID", "#1f7a3a", "#f1c40f", "Yigezu Bogale,Habtamu Gezahegn,Dawit Tefera,Firew Solomon,Mulualem Mesfin"),
  T("lal", "LA Lakers", "LAL", "#552583", "#fdb927", "James,Doncic,Reaves"),
  T("bos", "Boston Celtics", "BOS", "#007a33", "#ffffff", "Tatum,Brown,White"),
  T("gsw", "Golden State", "GSW", "#1d428a", "#ffc72c", "Curry,Butler,Green"),
  T("mia", "Miami Heat", "MIA", "#98002e", "#f9a01b", "Adebayo,Herro,Wiggins"),
];
export const team = (id: string): Team => {
  const known = TEAMS.find((t) => t.id === id);
  if (known) return known;
  if (id.startsWith("ext:")) {
    const name = id.slice(4);
    const palette = [["#147a3c", "#f1c40f"], ["#2456a6", "#ffffff"], ["#8d2434", "#f2d16b"], ["#59358f", "#ffffff"]] as const;
    const colours = palette[hash(id) % palette.length] ?? palette[0];
    const short = name.split(/\s+/).map((x) => x[0] ?? "").join("").slice(0, 3).toUpperCase() || "FC";
    return { id, name, short, c1: colours[0], c2: colours[1], players: [] };
  }
  return TEAMS[0]!;
};

export type League = { id: string; name: string; short: string };
export const LEAGUES: League[] = [
  { id: "ucl", name: "UEFA Champions League", short: "UCL" },
  { id: "epl", name: "English Premier League", short: "EPL" },
  { id: "lal", name: "La Liga", short: "La Liga" },
  { id: "eth", name: "Ethiopian Premier League", short: "ETH" },
  { id: "nba", name: "NBA", short: "NBA" },
];
export const league = (id: string): League => {
  const known = LEAGUES.find((l) => l.id === id);
  if (known) return known;
  const names: Record<string, string> = {
    "api:soccer_epl": "English Premier League",
    "api:soccer_spain_la_liga": "La Liga",
    "api:soccer_uefa_champs_league": "UEFA Champions League",
  };
  return { id, name: names[id] ?? "Football", short: names[id] ?? "Football" };
};

export type Match = {
  id: string; sport: "football" | "basket"; league: string; home: string; away: string;
  day: "live" | "today" | "tomorrow"; time: string; odds: [number, number, number];
  init?: { min: number; hs: number; as: number; cor: number; scorers: string[] }; superBoost?: number;
  external?: boolean; completed?: boolean; commenceTime?: string; realMarkets?: Market[];
};
const M = (id: string, lg: string, home: string, away: string, day: Match["day"], time: string, odds: [number, number, number], extra: Partial<Match> = {}): Match => ({
  id, sport: lg === "nba" ? "basket" : "football", league: lg, home, away, day, time, odds, ...extra,
});

// Base prices; the +0.02 boost is applied wherever an odd is shown.
export const MATCHES: Match[] = [
  M("m1", "ucl", "rma", "mci", "live", "", [2.15, 3.2, 3.45], { init: { min: 58, hs: 1, as: 1, cor: 7, scorers: ["Vinicius", "Haaland"] } }),
  M("m2", "epl", "liv", "mun", "live", "", [1.72, 3.8, 4.6], { init: { min: 33, hs: 1, as: 0, cor: 4, scorers: ["Salah"] } }),
  M("m3", "eth", "stg", "ecf", "live", "", [2.3, 2.95, 3.2], { init: { min: 12, hs: 0, as: 0, cor: 1, scorers: [] } }),
  M("m4", "lal", "bar", "atm", "live", "", [1.9, 3.5, 4.0], { init: { min: 47, hs: 0, as: 1, cor: 5, scorers: ["Griezmann"] } }),
  M("m5", "epl", "ars", "che", "today", "19:45", [1.85, 3.4, 4.1], { superBoost: 0.3 }),
  M("m6", "epl", "tot", "new", "today", "21:00", [2.4, 3.45, 2.8]),
  M("m7", "eth", "fas", "bdk", "today", "16:00", [2.1, 2.9, 3.6]),
  M("m8", "ucl", "bay", "psg", "today", "22:00", [2.05, 3.6, 3.3], { superBoost: 0.35 }),
  M("m9", "nba", "lal", "bos", "today", "23:30", [2.1, 0, 1.72]),
  M("m10", "ucl", "int", "juv", "tomorrow", "21:45", [2.0, 3.2, 3.8], { superBoost: 0.4 }),
  M("m11", "ucl", "dor", "nap", "tomorrow", "22:00", [2.25, 3.4, 3.05]),
  M("m12", "eth", "hdy", "sid", "tomorrow", "15:00", [2.5, 2.85, 2.95]),
  M("m13", "epl", "avl", "mun", "tomorrow", "17:30", [2.0, 3.5, 3.6]),
  M("m14", "lal", "atm", "rma", "tomorrow", "22:00", [2.9, 3.3, 2.4]),
  M("m15", "nba", "gsw", "mia", "tomorrow", "03:00", [1.65, 0, 2.25]),
];
export const match = (id: string) => MATCHES.find((m) => m.id === id);
export const matchTitle = (m: { home: string; away: string }) => `${team(m.home).name} vs ${team(m.away).name}`;

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Opt = { pick: string; label: string; odd: number };
export type Market = { key: string; tab: string; title: string; opts: Opt[] };
export const MARKET_TABS = ["1X2", "Double Chance", "Over/Under", "GG/NG", "Corners", "Handicap", "Correct Score"];

const price = (p: number) => boostOdd(Math.min(151, Math.max(1.01, Math.round(94 / Math.max(p, 0.004)) / 100)));
const fact = [1, 1, 2, 6, 24, 120, 720, 5040];
const pois = (l: number, k: number) => (Math.exp(-l) * l ** k) / (fact[k] ?? 5040);

function scoreGrid(m: Match) {
  const [a, , c] = m.odds;
  const s = 1 / a - 1 / c;
  const lh = Math.max(0.5, 1.4 + s * 1.3);
  const la = Math.max(0.4, 1.2 - s * 1.3);
  const g: { h: number; a: number; p: number }[] = [];
  for (let h = 0; h <= 6; h++) for (let k = 0; k <= 6; k++) g.push({ h, a: k, p: pois(lh, h) * pois(la, k) });
  return g;
}

export function getMarkets(m: Match, liveOdds?: [number, number, number]): Market[] {
  if (m.realMarkets) return m.realMarkets;
  const H = team(m.home).name;
  const A = team(m.away).name;
  const [o1, ox, o2] = liveOdds ?? [boostOdd(m.odds[0]), m.odds[1] ? boostOdd(m.odds[1]) : 0, boostOdd(m.odds[2])];
  const main: Market = {
    key: "1x2", tab: "1X2", title: m.sport === "basket" ? "Match Winner" : "Match Result (1X2)",
    opts: [{ pick: "1", label: H, odd: o1 }, ...(ox ? [{ pick: "X", label: "Draw", odd: ox }] : []), { pick: "2", label: A, odd: o2 }],
  };
  if (m.sport === "basket") return [main];
  const g = scoreGrid(m);
  const P = (f: (x: { h: number; a: number }) => boolean) => g.filter(f).reduce((s, x) => s + x.p, 0);
  const p1 = P((x) => x.h > x.a), px = P((x) => x.h === x.a), p2 = P((x) => x.h < x.a);
  const shift = ((hash(m.id) % 9) - 4) / 100;
  const out: Market[] = [main];
  out.push({ key: "dc", tab: "Double Chance", title: "Double Chance", opts: [
    { pick: "1X", label: `${H} or Draw`, odd: price(p1 + px) },
    { pick: "12", label: `${H} or ${A}`, odd: price(p1 + p2) },
    { pick: "X2", label: `Draw or ${A}`, odd: price(px + p2) },
  ] });
  for (const line of [0.5, 1.5, 2.5, 3.5, 4.5]) {
    const po = P((x) => x.h + x.a > line);
    out.push({ key: "ou", tab: "Over/Under", title: `Total Goals ${line}`, opts: [
      { pick: `O${line}`, label: `Over ${line}`, odd: price(po) }, { pick: `U${line}`, label: `Under ${line}`, odd: price(1 - po) },
    ] });
  }
  const gg = P((x) => x.h > 0 && x.a > 0);
  out.push({ key: "btts", tab: "GG/NG", title: "Both Teams to Score", opts: [
    { pick: "GG", label: "Yes (GG)", odd: price(gg) }, { pick: "NG", label: "No (NG)", odd: price(1 - gg) },
  ] });
  [[8.5, 0.62], [9.5, 0.5], [10.5, 0.38]].forEach(([line, p]) => {
    out.push({ key: "cor", tab: "Corners", title: `Total Corners ${line}`, opts: [
      { pick: `O${line}`, label: `Over ${line}`, odd: price(p! + shift) }, { pick: `U${line}`, label: `Under ${line}`, odd: price(1 - p! - shift) },
    ] });
  });
  for (const line of [-1.5, -0.5, 0.5, 1.5]) {
    const ph = P((x) => x.h - x.a + line > 0);
    const sg = (n: number) => (n > 0 ? `+${n}` : `${n}`);
    out.push({ key: "ah", tab: "Handicap", title: `Asian Handicap ${sg(line)}`, opts: [
      { pick: `H${sg(line)}`, label: `${H} ${sg(line)}`, odd: price(ph) }, { pick: `A${sg(-line)}`, label: `${A} ${sg(-line)}`, odd: price(1 - ph) },
    ] });
  }
  out.push({ key: "eh", tab: "Handicap", title: "European Handicap (0:1)", opts: [
    { pick: "1", label: `${H} (-1)`, odd: price(P((x) => x.h - x.a > 1)) },
    { pick: "X", label: "Draw (-1)", odd: price(P((x) => x.h - x.a === 1)) },
    { pick: "2", label: `${A} (+1)`, odd: price(P((x) => x.h - x.a < 1)) },
  ] });
  out.push({ key: "cs", tab: "Correct Score", title: "Correct Score", opts: g.filter((x) => x.h <= 3 && x.a <= 3)
    .map((x) => ({ pick: `${x.h}-${x.a}`, label: `${x.h} - ${x.a}`, odd: price(x.p) })) });
  return out;
}

export function scorerOpts(m: Match): Opt[] {
  const mk = (t: Team, base: number) => t.players.slice(0, 3).map((p, i) => ({ pick: p, label: `${p} (${t.short})`, odd: boostOdd(base + i * 0.55) }));
  return [...mk(team(m.home), 1.6 + m.odds[0] * 0.35), ...mk(team(m.away), 1.6 + m.odds[2] * 0.35)];
}

export type Result = { hs: number; as: number; cor: number; scorers: string[] };
export function judge(market: string, pick: string, r: Result): boolean {
  const d = r.hs - r.as;
  const tot = r.hs + r.as;
  switch (market) {
    case "1x2": return pick === "1" ? d > 0 : pick === "X" ? d === 0 : d < 0;
    case "dc": return pick === "1X" ? d >= 0 : pick === "12" ? d !== 0 : d <= 0;
    case "ou": return pick.startsWith("O") ? tot > Number(pick.slice(1)) : tot < Number(pick.slice(1));
    case "btts": return pick === "GG" ? r.hs > 0 && r.as > 0 : !(r.hs > 0 && r.as > 0);
    case "cor": return pick.startsWith("O") ? r.cor > Number(pick.slice(1)) : r.cor < Number(pick.slice(1));
    case "ah": return (pick.startsWith("H") ? d : -d) + Number(pick.slice(1)) > 0;
    case "eh": return pick === "1" ? d > 1 : pick === "X" ? d === 1 : d < 1;
    case "cs": return pick === `${r.hs}-${r.as}`;
    case "sc": return r.scorers.includes(pick);
    default: return false;
  }
}

/** Live 1X2 prices move with the score and the clock. */
export function liveOdds(m: Match, ls: { min: number; hs: number; as: number }): [number, number, number] {
  const [a, b, c] = m.odds;
  const d = ls.hs - ls.as;
  const w = 0.5 + ls.min / 90;
  let p1 = (1 / a) * Math.exp(1.4 * d * w);
  let px = (1 / b) * Math.exp(-Math.abs(d) * w) * (0.8 + ls.min / 150);
  let p2 = (1 / c) * Math.exp(-1.4 * d * w);
  const s = p1 + px + p2;
  p1 /= s; px /= s; p2 /= s;
  const pr = (p: number) => boostOdd(Math.min(81, Math.max(1.01, Math.round(94 / p) / 100)));
  return [pr(p1), pr(px), pr(p2)];
}

// ---- Standings, club history, tips (generated the same way every time) ----
const LEAGUE_TEAMS: Record<string, string[]> = {
  epl: ["Arsenal", "Liverpool", "Manchester City", "Chelsea", "Newcastle", "Aston Villa", "Tottenham", "Manchester United"],
  lal: ["Barcelona", "Real Madrid", "Atletico Madrid", "Athletic Club", "Villarreal", "Real Betis", "Sevilla", "Valencia"],
  ucl: ["Bayern Munich", "Inter", "Paris SG", "Real Madrid", "Manchester City", "Dortmund", "Juventus", "Napoli"],
  eth: ["Saint George", "Ethiopian Coffee", "Fasil Kenema", "Bahir Dar Kenema", "Hadiya Hossana", "Sidama Coffee", "Adama City", "Hawassa City"],
};
export function standings(lg: string) {
  const r = rng(hash(lg));
  return (LEAGUE_TEAMS[lg] ?? []).map((name, i) => {
    const w = Math.max(2, 11 - i - Math.floor(r() * 2));
    const d = 1 + Math.floor(r() * 4);
    const l = Math.max(0, 15 - w - d);
    return { name, p: w + d + l, w, d, l, gd: (w - l) * 2 + Math.floor(r() * 4), pts: w * 3 + d };
  }).sort((a, b) => b.pts - a.pts || b.gd - a.gd);
}

export function clubHistory(id: string) {
  const t = team(id);
  const r = rng(hash(id));
  const pool = TEAMS.filter((x) => x.id !== id && x.players.length > 3);
  return [0, 1, 2, 3, 4].map((i) => {
    const opp = pool[Math.floor(r() * pool.length)] ?? pool[0]!;
    const homeGame = r() > 0.5;
    const gf = Math.floor(r() * 4), ga = Math.floor(r() * 3);
    const mins = (n: number) => Array.from({ length: n }, () => 3 + Math.floor(r() * 86)).sort((a, b) => a - b);
    const pick = (x: Team) => x.players[Math.floor(r() * x.players.length)] ?? x.short;
    const goals = [...mins(gf).map((min) => ({ min, player: pick(t), own: true })), ...mins(ga).map((min) => ({ min, player: pick(opp), own: false }))].sort((a, b) => a.min - b.min);
    const subs = mins(2).map((min) => ({ min: Math.max(46, min), on: pick(t), off: pick(t) })).filter((s) => s.on !== s.off);
    const cards = mins(1 + Math.floor(r() * 2)).map((min) => ({ min, player: pick(r() > 0.5 ? t : opp), red: r() > 0.88 }));
    return { opp, homeGame, gf, ga, goals, subs, cards, date: `${3 + i * 4} days ago` };
  });
}

/** Win-only tips: always home win (1) or away win (2), never a draw. */
export const TIPS = MATCHES.filter((m) => m.sport === "football" && m.day !== "live").slice(0, 6).map((m) => {
  const pick = m.odds[0] <= m.odds[2] ? "1" : "2";
  const base = pick === "1" ? m.odds[0] : m.odds[2];
  return { m, pick, odd: boostOdd(base), conf: Math.min(92, Math.round(60 + (1 / base) * 55)) };
});

export type GameKind = "jebena" | "aviator" | "rocket" | "bajaj" | "cups" | "bingo" | "slots";
export const GAMES: { id: GameKind; name: string; provider: string; cat: "Slots" | "Casino"; hot: boolean; tag: string }[] = [
  { id: "jebena", name: "Jebena Pour", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Crash" },
  { id: "aviator", name: "VIP Aviator", provider: "Spribe", cat: "Casino", hot: true, tag: "Crash" },
  { id: "bajaj", name: "Bajaj Rush", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Crash" },
  { id: "rocket", name: "Soda Rocket", provider: "TaDa Gaming", cat: "Casino", hot: false, tag: "Crash" },
  { id: "cups", name: "3 Sini & Berbere", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Pick" },
  { id: "bingo", name: "Royal Bingo", provider: "TaDa Gaming", cat: "Casino", hot: false, tag: "Bingo" },
  { id: "slots", name: "Habesha 777", provider: "TaDa Gaming", cat: "Slots", hot: false, tag: "Slot" },
];

export const WINNERS = [
  ["+251 91•••482", "VIP Aviator", 18450], ["+251 93•••107", "Jebena Pour", 7320], ["+251 71•••655", "Sports Multi-Bet", 42900],
  ["+251 92•••013", "Bajaj Rush", 3150], ["+251 94•••870", "Jebena Pour", 12600], ["+251 70•••294", "Sports", 9800],
  ["+251 96•••561", "VIP Aviator", 26750], ["+251 91•••338", "Royal Bingo", 5400],
] as const;

export const LEADERBOARD = [
  ["+251 91•••482", 184500, 10000], ["+251 71•••655", 142900, 5000], ["+251 96•••561", 96750, 2500], ["+251 94•••870", 71200, 1000],
  ["+251 93•••107", 58320, 1000], ["+251 92•••013", 43150, 500], ["+251 70•••294", 39800, 500], ["+251 91•••338", 25400, 500],
] as const;

/** The 11 Super Jackpot matches: home, away, day, kick-off. */
export const JACKPOT_MATCHES: [string, string, "today" | "tomorrow", string][] = [
  ["stg", "fas", "today", "15:00"], ["ecf", "bdk", "today", "17:00"], ["ars", "liv", "today", "18:30"], ["mci", "che", "today", "20:00"],
  ["mun", "tot", "today", "21:00"], ["rma", "bar", "today", "22:00"], ["new", "avl", "tomorrow", "16:00"], ["atm", "bay", "tomorrow", "18:30"],
  ["psg", "int", "tomorrow", "20:00"], ["juv", "mil", "tomorrow", "21:45"], ["dor", "nap", "tomorrow", "22:00"],
];

// ---- Virtual league: a new 2-minute round all day ----
export const V_ROUND = 120_000;
export const V_BET = 35_000;
export const V_END = 110_000;
const V_TEAMS = ["Addis Lions", "Gondar Castles", "Hawassa Lakers", "Dire Dawa Express", "Mekelle Stars", "Jimma Beans", "Adama City", "Bahir Dar Waves"];
export function virtualRound(round: number) {
  const r = rng(round * 7919 + 13);
  const order = V_TEAMS.map((n) => ({ n, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.n);
  return [0, 1, 2, 3].map((i) => {
    const sh = 0.3 + r() * 0.4;
    const p1 = sh * 0.74, p2 = (1 - sh) * 0.74, px = 0.26;
    const odds: [number, number, number] = [price(p1), price(px), price(p2)];
    const n = Math.floor(r() * 5);
    const goals = Array.from({ length: n }, () => ({ min: 1 + Math.floor(r() * 89), home: r() < sh + 0.05 })).sort((a, b) => a.min - b.min);
    return { id: `v${round}-${i}`, home: order[i * 2] ?? "Home", away: order[i * 2 + 1] ?? "Away", odds, goals };
  });
}
export function virtualResult(matchId: string, now: number): Result | null {
  const mt = /^v(\d+)-(\d)$/.exec(matchId);
  if (!mt) return null;
  const round = Number(mt[1]);
  if (now < round * V_ROUND + V_END) return null;
  const f = virtualRound(round)[Number(mt[2])];
  if (!f) return null;
  return { hs: f.goals.filter((g) => g.home).length, as: f.goals.filter((g) => !g.home).length, cor: 0, scorers: [] };
}
