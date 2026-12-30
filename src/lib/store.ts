import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Result } from "./data";
import { PROMO_CODES, depositError, slipTotals, validPhone, withdrawError } from "./rules";

export type Sel = {
  key: string;
  matchId: string;
  title: string;
  market: string;
  pick: string;
  label: string;
  odd: number;
  /** Kick-off shown on jackpot tickets. */
  ko?: [day: "today" | "tomorrow", time: string];
  legs?: { market: string; pick: string; label: string }[];
  res?: "won" | "lost";
};
export type Ticket = {
  id: string;
  dbId?: string;
  online?: boolean;
  at: number;
  kind: "sport" | "virtual" | "jackpot";
  stake: number;
  sels: Sel[];
  odds: number;
  pct: number;
  potential: number;
  status: "open" | "won" | "lost" | "cashed";
  payout: number;
  free: boolean;
};
export type Tx = {
  id: string;
  at: number;
  type:
    | "Deposit"
    | "Withdrawal"
    | "Bet"
    | "Bet Win"
    | "Game"
    | "Game Win"
    | "Bonus"
    | "Transfer"
    | "Cash Out";
  amount: number;
  note: string;
  status?: string;
  method?: string;
};
export type Notif = { id: string; at: number; title: string; body: string; read: boolean };
export type Toast = {
  id: string;
  kind: "goal" | "win" | "info" | "error";
  title: string;
  body: string;
};
export type LiveState = Result & {
  min: number;
  status: "live" | "ft";
  ev: string;
  side: "h" | "a";
  ftAt: number;
};
type Day = {
  date: string;
  staked: number;
  bets: number;
  rounds: number;
  deposited: number;
  claimed: string[];
};

const initLive = (): Record<string, LiveState> => ({});
export const todayStr = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 9);
const freshDay = (): Day => ({
  date: todayStr(),
  staked: 0,
  bets: 0,
  rounds: 0,
  deposited: 0,
  claimed: [],
});

type State = {
  balance: number;
  freeBet: number;
  freeSpins: number;
  user: { id: string; email: string; phone: string } | null;
  accountError: string | null;
  lang: "en" | "am";
  oddsFmt: "dec" | "frac";
  favTeams: string[];
  favLeagues: string[];
  favGames: string[];
  slip: Sel[];
  tickets: Ticket[];
  txs: Tx[];
  notifs: Notif[];
  codes: Record<string, Sel[]>;
  quickOn: boolean;
  quickAmt: number;
  dailyLimit: number;
  day: Day;
  points: number;
  cashback: number;
  sound: boolean;
  lastWheel: string;
  usedPromos: string[];
  refClaimed: string[];
  agent: boolean;
  refCode: string;
  toasts: Toast[];
  live: Record<string, LiveState>;
  ui: { login: boolean; search: boolean; notifs: boolean; slip: boolean };
  toast: (kind: Toast["kind"], title: string, body?: string) => void;
  notify: (title: string, body: string) => void;
  setUi: (p: Partial<State["ui"]>) => void;
  toggleSel: (s: Sel) => void;
  toggleFav: (k: "favTeams" | "favLeagues" | "favGames", id: string) => void;
  today: () => Day;
  /** Takes a stake from the wallet. Returns an error message or null. */
  spend: (amount: number, type: Tx["type"], note: string, round?: boolean) => string | null;
  credit: (amount: number, type: Tx["type"], note: string) => void;
  addFree: (amount: number, note: string) => void;
  placeTicket: (stake: number, sels: Sel[], kind: Ticket["kind"], free?: boolean) => string | null;
  cashOut: (id: string) => void;
  deposit: (amount: number, method: string) => string | null;
  withdraw: (amount: number, method: string) => string | null;
  transfer: (phone: string, amount: number) => string | null;
  redeem: (code: string) => string | null;
};

export const cashValue = (t: Ticket) => {
  if (t.status !== "open" || t.free || t.kind !== "sport") return 0;
  const won = t.sels.filter((s) => s.res === "won").reduce((a, s) => a * s.odd, 1);
  return Math.round(Math.min(t.potential * 0.95, t.stake * won * 0.9) * 100) / 100;
};

export const useApp = create<State>()(
  persist(
    (set, get) => ({
      balance: 0,
      freeBet: 0,
      freeSpins: 0,
      user: null,
      accountError: null,
      lang: "en",
      oddsFmt: "dec",
      favTeams: [],
      favLeagues: [],
      favGames: [],
      slip: [],
      tickets: [],
      txs: [],
      notifs: [
        {
          id: "n1",
          at: 0,
          title: "Welcome to 4-3-3 BET",
          body: "Claim your 100% first deposit bonus today.",
          read: false,
        },
        {
          id: "n2",
          at: 0,
          title: "Promo code",
          body: "Enter 433WIN in your wallet for a 50 ETB free bet.",
          read: false,
        },
      ],
      codes: {},
      quickOn: false,
      quickAmt: 50,
      dailyLimit: 0,
      day: { date: "", staked: 0, bets: 0, rounds: 0, deposited: 0, claimed: [] },
      points: 0,
      cashback: 0,
      sound: true,
      lastWheel: "",
      usedPromos: [],
      refClaimed: [],
      agent: false,
      refCode: "",
      toasts: [],
      live: initLive(),
      ui: { login: false, search: false, notifs: false, slip: false },

      toast: (kind, title, body = "") => {
        const id = uid();
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, kind, title, body }] }));
        setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4200);
      },
      notify: (title, body) =>
        set((s) => ({
          notifs: [{ id: uid(), at: Date.now(), title, body, read: false }, ...s.notifs].slice(
            0,
            40,
          ),
        })),
      setUi: (p) => set((s) => ({ ui: { ...s.ui, ...p } })),
      toggleSel: (sel) =>
        set((s) => {
          if (s.slip.some((x) => x.key === sel.key))
            return { slip: s.slip.filter((x) => x.key !== sel.key) };
          return { slip: [...s.slip.filter((x) => x.matchId !== sel.matchId), sel] };
        }),
      toggleFav: (k, id) =>
        set(
          (s) =>
            ({
              [k]: s[k].includes(id) ? s[k].filter((x) => x !== id) : [...s[k], id],
            }) as Partial<State>,
        ),
      today: () => {
        const d = get().day;
        if (d.date === todayStr()) return d;
        const n = freshDay();
        set({ day: n });
        return n;
      },
      spend: (amount, type, note, round = false) => {
        const s = get();
        if (!s.user) {
          s.setUi({ login: true });
          return "Please log in to play";
        }
        if (amount > s.balance) return "Insufficient balance. Please deposit.";
        const d = s.today();
        if (s.dailyLimit > 0 && d.staked + amount > s.dailyLimit)
          return `Daily stake limit of ${s.dailyLimit} ETB reached`;
        set({
          balance: Math.round((s.balance - amount) * 100) / 100,
          day: {
            ...d,
            staked: d.staked + amount,
            bets: d.bets + (round ? 0 : 1),
            rounds: d.rounds + (round ? 1 : 0),
          },
          points: s.points + Math.round(amount / 10),
          cashback: Math.round((s.cashback + amount * 0.02) * 100) / 100,
          txs: [{ id: uid(), at: Date.now(), type, amount: -amount, note }, ...s.txs].slice(0, 200),
        });
        return null;
      },
      credit: (amount, type, note) =>
        set((s) => ({
          balance: Math.round((s.balance + amount) * 100) / 100,
          txs: [{ id: uid(), at: Date.now(), type, amount, note }, ...s.txs].slice(0, 200),
        })),
      addFree: (amount, note) => {
        set((s) => ({
          freeBet: s.freeBet + amount,
          txs: [
            {
              id: uid(),
              at: Date.now(),
              type: "Bonus" as const,
              amount,
              note: `${note} (Free Bet)`,
            },
            ...s.txs,
          ].slice(0, 200),
        }));
        get().notify("Free Bet credited", `${amount} ETB Free Bet: ${note}`);
      },
      placeTicket: (stake, sels, kind, free = false) => {
        const s = get();
        if (!s.user) {
          s.setUi({ login: true });
          return "Please log in to place a bet";
        }
        if (!sels.length) return "Add a selection first";
        if (!(stake >= 10)) return "Minimum stake is 10 ETB";
        const note =
          kind === "jackpot"
            ? "Super Jackpot entry"
            : `${sels.length > 1 ? "Multi-Bet" : "Single"} · ${sels[0]?.title ?? ""}`;
        if (free) {
          if (stake > s.freeBet) return `You have ${s.freeBet} ETB Free Bet`;
          const d = s.today();
          set({ freeBet: s.freeBet - stake, day: { ...d, bets: d.bets + 1 } });
        } else {
          const err = s.spend(stake, "Bet", note);
          if (err) return err;
        }
        const t = slipTotals(
          stake,
          sels.map((x) => x.odd),
        );
        const id = `433-${Math.floor(100000 + Math.random() * 900000)}`;
        const ticket: Ticket = {
          id,
          at: Date.now(),
          kind,
          stake,
          sels: sels.map((x) => ({ ...x })),
          odds: t.total,
          pct: t.pct,
          potential: free ? t.potential - stake : t.potential,
          status: "open",
          payout: 0,
          free,
        };
        set((st) => ({ tickets: [ticket, ...st.tickets].slice(0, 100) }));
        return null;
      },
      cashOut: (id) => {
        const s = get();
        const t = s.tickets.find((x) => x.id === id);
        if (!t || t.online) return;
        const v = cashValue(t);
        if (v <= 0) return;
        set({
          tickets: s.tickets.map((x) =>
            x.id === id ? { ...x, status: "cashed" as const, payout: v } : x,
          ),
        });
        s.credit(v, "Cash Out", `Ticket #${id}`);
        s.toast("win", "Cashed out", `+${v.toFixed(2)} ETB added to your wallet`);
      },
      deposit: (amount, method) => {
        const s = get();
        if (!s.user) {
          s.setUi({ login: true });
          return "Please log in first";
        }
        const e = depositError(amount);
        if (e) return e;
        const d = s.today();
        set({ day: { ...d, deposited: d.deposited + amount } });
        s.credit(amount, "Deposit", method);
        s.notify("Deposit successful", `${amount} ETB via ${method}`);
        return null;
      },
      withdraw: (amount, method) => {
        const s = get();
        if (!s.user) {
          s.setUi({ login: true });
          return "Please log in first";
        }
        const e = withdrawError(amount, s.balance);
        if (e) return e;
        s.credit(-amount, "Withdrawal", method);
        s.notify("Withdrawal requested", `${amount} ETB to ${method}`);
        return null;
      },
      transfer: (phone, amount) => {
        const s = get();
        if (!s.user) {
          s.setUi({ login: true });
          return "Please log in first";
        }
        if (!validPhone(phone)) return "Enter a valid +251 9... or 7... number";
        if (phone === s.user.phone || `+251${phone}` === s.user.phone)
          return "You cannot send money to yourself";
        if (!(amount >= 10)) return "Minimum transfer is 10 ETB";
        if (amount > s.balance) return "Insufficient balance";
        s.credit(-amount, "Transfer", `To +251 ${phone}`);
        return null;
      },
      redeem: (raw) => {
        const s = get();
        const code = raw.trim().toUpperCase();
        const v = PROMO_CODES[code];
        if (!v) return "Invalid promo code";
        if (s.usedPromos.includes(code)) return "You already used this code";
        set({ usedPromos: [...s.usedPromos, code] });
        s.addFree(v, `Promo ${code}`);
        return null;
      },
    }),
    {
      name: "433bet",
      skipHydration: true,
      partialize: (s) => {
        // Auth sessions are owned by Supabase. Never persist a password, profile,
        // wallet, tickets or transactions in the app's device-storage entry.
        const {
          toasts: _t,
          live: _l,
          ui: _u,
          user: _user,
          balance: _b,
          freeBet: _f,
          tickets: _tickets,
          txs: _txs,
          accountError: _e,
          ...rest
        } = s;
        return rest;
      },
      merge: (persisted, current) => {
        // Also strip account data written by the old device-only version.
        const {
          toasts: _t,
          live: _l,
          ui: _u,
          user: _user,
          lastUser: _last,
          balance: _b,
          freeBet: _f,
          tickets: _tickets,
          txs: _txs,
          accountError: _e,
          ...settings
        } = (persisted ?? {}) as Partial<State> & { lastUser?: unknown };
        return {
          ...current,
          ...settings,
          user: null,
          balance: 0,
          freeBet: 0,
          tickets: [],
          txs: [],
          accountError: null,
        };
      },
    },
  ),
);
