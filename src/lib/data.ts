import { boostOdd } from "./rules";

export type Team = {
  id: string;
  name: string;
  short: string;
  c1: string;
  c2: string;
  players: string[];
};
const T = (
  id: string,
  name: string,
  short: string,
  c1: string,
  c2: string,
  players: string,
): Team => ({
  id,
  name,
  short,
  c1,
  c2,
  players: players.split(","),
});

// Reference colours and crests for clubs. Betting fixtures and scores come only
// from The Odds API; no match in this file is offered for real-money betting.
export const TEAMS: Team[] = [
  T(
    "rma",
    "Real Madrid",
    "RMA",
    "#f5f5f5",
    "#c9a227",
    "Vinicius,Bellingham,Mbappe,Valverde,Rodrygo",
  ),
  T("mci", "Manchester City", "MCI", "#6cabdd", "#1c2c5b", "Haaland,Foden,Rodri,Doku,Silva"),
  T("ars", "Arsenal", "ARS", "#ef0107", "#ffffff", "Saka,Odegaard,Rice,Havertz,Martinelli"),
  T("che", "Chelsea", "CHE", "#034694", "#ffffff", "Palmer,Jackson,Fernandez,Neto,Caicedo"),
  T("liv", "Liverpool", "LIV", "#c8102e", "#00b2a9", "Salah,Gakpo,Szoboszlai,Diaz,Mac Allister"),
  T(
    "mun",
    "Manchester United",
    "MUN",
    "#da291c",
    "#fbe122",
    "Fernandes,Hojlund,Garnacho,Mainoo,Amad",
  ),
  T("bar", "Barcelona", "BAR", "#a50044", "#004d98", "Yamal,Lewandowski,Raphinha,Pedri,Olmo"),
  T(
    "atm",
    "Atletico Madrid",
    "ATM",
    "#cb3524",
    "#272e61",
    "Griezmann,Alvarez,Llorente,Koke,Sorloth",
  ),
  T("bay", "Bayern Munich", "BAY", "#dc052d", "#0066b2", "Kane,Musiala,Olise,Kimmich,Sane"),
  T("psg", "Paris SG", "PSG", "#004170", "#da291c", "Dembele,Barcola,Vitinha,Hakimi,Doue"),
  T("int", "Inter", "INT", "#0068a8", "#111111", "Martinez,Thuram,Barella,Dimarco,Calhanoglu"),
  T(
    "juv",
    "Juventus",
    "JUV",
    "#111111",
    "#ffffff",
    "Vlahovic,Yildiz,Locatelli,Conceicao,Koopmeiners",
  ),
  T("tot", "Tottenham", "TOT", "#ffffff", "#132257", "Son,Maddison,Solanke,Kulusevski,Johnson"),
  T("new", "Newcastle", "NEW", "#241f20", "#ffffff", "Isak,Gordon,Guimaraes,Barnes,Joelinton"),
  T("avl", "Aston Villa", "AVL", "#670e36", "#95bfe5", "Watkins,Rogers,McGinn,Tielemans,Bailey"),
  T("mil", "AC Milan", "MIL", "#fb090b", "#ffffff", "Leao,Pulisic,Reijnders,Morata,Hernandez"),
  T("dor", "Dortmund", "BVB", "#fde100", "#111111", "Guirassy,Brandt,Adeyemi,Gittens,Sabitzer"),
  T(
    "nap",
    "Napoli",
    "NAP",
    "#12a0d7",
    "#ffffff",
    "Lukaku,Kvaratskhelia,McTominay,Politano,Anguissa",
  ),
  T(
    "stg",
    "Saint George",
    "STG",
    "#f6c400",
    "#b5121b",
    "Abel Yalew,Getaneh Kebede,Hayder Sherefa,Amanuel G.,Natnael Zeleke",
  ),
  T(
    "ecf",
    "Ethiopian Coffee",
    "BUN",
    "#5a2d0c",
    "#f1c40f",
    "Abubeker Nasser,Mesud Mohammed,Tafesse Solomon,Amanuel Yohannes,Robel Teklemichael",
  ),
  T(
    "fas",
    "Fasil Kenema",
    "FAS",
    "#c8102e",
    "#ffffff",
    "Mujib Kassim,Surafel Dagnachew,Shemeket Gugsa,Bezabeh Meleyo,Okiki Afolabi",
  ),
  T(
    "bdk",
    "Bahir Dar Kenema",
    "BDK",
    "#0b6fb8",
    "#ffffff",
    "Fuad Fereja,Chirotaw Lakew,Aliaze Yimer,Habtamu Tadesse,Mesfin Tafesse",
  ),
  T(
    "hdy",
    "Hadiya Hossana",
    "HDY",
    "#0a8f3c",
    "#ffffff",
    "Bereket Desta,Dawa Hotessa,Samuel Yohannes,Tsegaye Berhanu,Efrem Zekarias",
  ),
  T(
    "sid",
    "Sidama Coffee",
    "SID",
    "#1f7a3a",
    "#f1c40f",
    "Yigezu Bogale,Habtamu Gezahegn,Dawit Tefera,Firew Solomon,Mulualem Mesfin",
  ),
];

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const team = (id: string): Team => {
  const known = TEAMS.find((t) => t.id === id);
  if (known) return known;
  const name = id.startsWith("ext:") ? id.slice(4) : id;
  const palette = [
    ["#147a3c", "#f1c40f"],
    ["#2456a6", "#ffffff"],
    ["#8d2434", "#f2d16b"],
    ["#59358f", "#ffffff"],
  ] as const;
  const colours = palette[hash(id) % palette.length] ?? palette[0];
  const short =
    name
      .split(/\s+/)
      .map((x) => x[0] ?? "")
      .join("")
      .slice(0, 3)
      .toUpperCase() || "FC";
  return { id, name, short, c1: colours[0], c2: colours[1], players: [] };
};

export type League = { id: string; name: string; short: string };
export const LEAGUES: League[] = [
  { id: "api:soccer_uefa_champs_league", name: "UEFA Champions League", short: "UCL" },
  { id: "api:soccer_epl", name: "English Premier League", short: "EPL" },
  { id: "api:soccer_spain_la_liga", name: "La Liga", short: "La Liga" },
];
export const league = (id: string): League =>
  LEAGUES.find((l) => l.id === id) ?? { id, name: "Football", short: "Football" };

export type Match = {
  id: string;
  sport: "football";
  league: string;
  home: string;
  away: string;
  day: "live" | "today" | "tomorrow";
  time: string;
  odds: [number, number, number];
  external: true;
  completed: boolean;
  commenceTime: string;
  realMarkets: Market[];
};

export type Opt = { pick: string; label: string; odd: number };
export type Market = { key: string; tab: string; title: string; opts: Opt[] };
export const MARKET_TABS = ["1X2", "Over/Under", "GG/NG"] as const;

/** Only prices supplied by the provider are playable. */
export const getMarkets = (m: Match): Market[] => m.realMarkets;
export const matchTitle = (m: { home: string; away: string }) =>
  `${team(m.home).name} vs ${team(m.away).name}`;

export type Result = { hs: number; as: number; cor: number; scorers: string[] };
/** Pure reference implementation of the same final-score rules enforced in SQL. */
export function judge(market: string, pick: string, r: Result): boolean {
  const d = r.hs - r.as;
  const tot = r.hs + r.as;
  switch (market) {
    case "1x2":
      return pick === "1" ? d > 0 : pick === "X" ? d === 0 : d < 0;
    case "ou":
      return /^[OU]\d+(\.\d+)?$/.test(pick)
        ? pick.startsWith("O")
          ? tot > Number(pick.slice(1))
          : tot < Number(pick.slice(1))
        : false;
    case "btts":
      return pick === "GG" ? r.hs > 0 && r.as > 0 : pick === "NG" ? !(r.hs > 0 && r.as > 0) : false;
    default:
      return false;
  }
}

export type GameKind =
  | "buna"
  | "cup"
  | "penalty"
  | "stones"
  | "axum"
  | "plinko"
  | "dice"
  | "tower"
  | "aviator"
  | "coinflip"
  | "rocket"
  | "keno"
  | "chest"
  | "hilo"
  | "slots";
export const GAMES: {
  id: GameKind;
  name: string;
  provider: string;
  cat: "Slots" | "Casino";
  hot: boolean;
  tag: string;
  rtp: number;
  emoji: string;
}[] = [
  { id: "buna", name: "Buna Bonus", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Crash", rtp: 96, emoji: "☕" },
  { id: "cup", name: "3-Cup Gold", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Shell", rtp: 96, emoji: "🥇" },
  { id: "penalty", name: "Penalty Shootout", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Football", rtp: 96, emoji: "⚽" },
  { id: "stones", name: "Gold & Stones", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Mines", rtp: 96, emoji: "💎" },
  { id: "axum", name: "Axum Spin", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Wheel", rtp: 96, emoji: "🎡" },
  { id: "plinko", name: "Plinko", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Plinko", rtp: 96, emoji: "🔻" },
  { id: "dice", name: "High-Low Dice", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Dice", rtp: 96, emoji: "🎲" },
  { id: "tower", name: "Tower Climb", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Tower", rtp: 96, emoji: "🏰" },
  { id: "aviator", name: "Aviator Jet", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Crash", rtp: 96, emoji: "✈️" },
  { id: "coinflip", name: "Coin Flip", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Coin", rtp: 96, emoji: "🪙" },
  { id: "rocket", name: "Limbo Rocket", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Limbo", rtp: 96, emoji: "🚀" },
  { id: "keno", name: "Keno", provider: "4-3-3 Originals", cat: "Casino", hot: false, tag: "Keno", rtp: 96, emoji: "🔢" },
  { id: "chest", name: "Treasure Chest", provider: "4-3-3 Originals", cat: "Casino", hot: true, tag: "Chest", rtp: 96, emoji: "🧰" },
  { id: "hilo", name: "Hi-Lo Cards", provider: "4-3-3 Originals", cat: "Casino", hot: false, tag: "Cards", rtp: 96, emoji: "🃏" },
  { id: "slots", name: "Mega 777 Slots", provider: "4-3-3 Originals", cat: "Slots", hot: true, tag: "Slots", rtp: 97, emoji: "🎰" }
];

/** Display helper retained for the owner's universal +0.02 odds rule. */
export const displayedOdd = (odd: number) => boostOdd(odd);
