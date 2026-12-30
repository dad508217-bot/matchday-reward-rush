import { matchTitle, type Market, type Match, type Opt } from "./data";
import type { Sel } from "./store";

/** Builds a slip selection from a provider-backed match and market only. */
export const mkSel = (m: Match, mk: Market, o: Opt, odd = o.odd): Sel => ({
  key: `${m.id}|${mk.key}|${o.pick}`,
  matchId: m.id,
  title: matchTitle(m),
  market: mk.key,
  pick: o.pick,
  label: `${mk.key === "1x2" ? "1X2" : mk.title}: ${o.label}`,
  odd,
});
