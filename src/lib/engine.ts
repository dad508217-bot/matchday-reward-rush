import { useEffect } from "react";
import { MATCHES, judge, matchTitle, team, virtualResult, type Result } from "./data";
import { useApp, type LiveState, type Sel } from "./store";

const selWon = (s: Sel, r: Result) => (s.legs ? s.legs.every((l) => judge(l.market, l.pick, r)) : judge(s.market, s.pick, r));

export function settleAll() {
  const s = useApp.getState();
  const now = Date.now();
  const results = (id: string): Result | null => {
    if (id.startsWith("v")) return virtualResult(id, now);
    const ls = s.live[id];
    return ls && ls.status === "ft" ? ls : null;
  };
  let changed = false;
  const tickets = s.tickets.map((t) => {
    // Online tickets are settled only by their database row; the device clock
    // must never credit a real wallet.
    if (t.online || t.status !== "open") return t;
    let touched = false;
    const sels = t.sels.map((x) => {
      if (x.res) return x;
      const r = results(x.matchId);
      if (!r) return x;
      touched = true;
      return { ...x, res: selWon(x, r) ? ("won" as const) : ("lost" as const) };
    });
    if (!touched) return t;
    changed = true;
    if (sels.some((x) => x.res === "lost")) return { ...t, sels, status: "lost" as const };
    if (sels.every((x) => x.res === "won")) {
      setTimeout(() => {
        const a = useApp.getState();
        a.credit(t.potential, "Bet Win", `Ticket #${t.id}`);
        a.toast("win", "Ticket Won! 🎉", `#${t.id} paid ${t.potential.toFixed(2)} ETB`);
        a.notify("Ticket Won!", `#${t.id} paid ${t.potential.toFixed(2)} ETB`);
      }, 0);
      return { ...t, sels, status: "won" as const, payout: t.potential };
    }
    return { ...t, sels };
  });
  if (changed) useApp.setState({ tickets });
}

export function tick() {
  const s = useApp.getState();
  const now = Date.now();
  const live = { ...s.live };
  const followed = (mid: string, lg: string, h: string, a: string) =>
    s.favLeagues.includes(lg) || s.favTeams.includes(h) || s.favTeams.includes(a) ||
    s.tickets.some((t) => t.status === "open" && t.sels.some((x) => x.matchId === mid));
  for (const m of MATCHES) {
    const ls = live[m.id];
    if (!ls) continue;
    if (ls.status === "ft") {
      if (now - ls.ftAt > 30_000) live[m.id] = { min: 1, hs: 0, as: 0, cor: 0, scorers: [], status: "live", ev: "Kick-off", side: "h", ftAt: 0 };
      continue;
    }
    const n: LiveState = { ...ls, min: ls.min + 1, scorers: [...ls.scorers] };
    const ph = 1 / m.odds[0] / (1 / m.odds[0] + 1 / m.odds[2]);
    n.side = Math.random() < ph ? "h" : "a";
    const r = Math.random();
    if (r < 0.034) {
      const t = team(n.side === "h" ? m.home : m.away);
      const who = t.players[Math.floor(Math.random() * t.players.length)] ?? t.short;
      if (n.side === "h") n.hs++;
      else n.as++;
      n.scorers.push(who);
      n.ev = "GOAL!";
      if (followed(m.id, m.league, m.home, m.away)) {
        const body = `${team(m.home).name} ${n.hs} - ${n.as} ${team(m.away).name} · ${who} ${n.min}'`;
        s.toast("goal", `⚽ GOAL! ${t.name}`, body);
        s.notify(`Goal: ${t.name}`, body);
      }
    } else if (r < 0.14) {
      n.cor++;
      n.ev = "Corner";
    } else n.ev = r < 0.5 ? "Dangerous Attack" : "Possession";
    if (n.min >= 90) {
      n.status = "ft";
      n.ftAt = now;
      n.ev = "Full Time";
      if (followed(m.id, m.league, m.home, m.away)) s.notify("Full Time", `${matchTitle(m)} ${n.hs} - ${n.as}`);
    }
    live[m.id] = n;
  }
  useApp.setState({ live });
  settleAll();
}

/** Starts the live match clock and loads the saved wallet on this device. */
export function useEngine() {
  useEffect(() => {
    void useApp.persist.rehydrate();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, []);
}
