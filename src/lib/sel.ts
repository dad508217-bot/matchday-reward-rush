import { getMarkets, match, matchTitle, type Market, type Match, type Opt } from "./data";
import type { Sel } from "./store";

export const mkSel = (m: Match, mk: Market, o: Opt, odd = o.odd): Sel => ({
  key: `${m.id}|${mk.key}|${o.pick}`, matchId: m.id, title: matchTitle(m), market: mk.key, pick: o.pick,
  label: `${mk.key === "1x2" ? "1X2" : mk.title}: ${o.label}`, odd,
});

export function winnerSel(matchId: string, pick: string, extra = 0): Sel | null {
  const m = match(matchId);
  const mk = m && getMarkets(m)[0];
  const o = mk?.opts.find((x) => x.pick === pick);
  if (!m || !mk || !o) return null;
  return mkSel(m, mk, o, Math.round((o.odd + extra) * 100) / 100);
}

export const PRESET_CODES: Record<string, [string, string][]> = {
  "#433-892": [["m5", "1"], ["m8", "1"], ["m10", "1"]],
  "#433-100": [["m6", "2"], ["m7", "1"], ["m11", "X"], ["m13", "1"], ["m14", "2"]],
};
