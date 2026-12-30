import { useEffect } from "react";
import type { RealtimeChannel, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { betStakeError, depositError, slipTotals, withdrawError } from "./rules";
import { useApp, type Sel, type Ticket, type Tx } from "./store";

type DbProfile = {
  id: string;
  email: string | null;
  phone: string | null;
  balance: number | string;
  free_bet: number | string | null;
};
type DbBet = {
  id: string;
  ticket_number: string | null;
  kind: string;
  stake: number | string;
  odds: number | string;
  bonus_pct: number | string | null;
  potential: number | string;
  payout: number | string | null;
  status: string;
  selections: unknown;
  free: boolean | null;
  created_at: string;
};
type DbTransaction = {
  id: string;
  type: string;
  amount: number | string;
  status: string | null;
  method: string | null;
  note: string | null;
  created_at: string;
};

let syncVersion = 0;

function message(error: { message: string } | null) {
  if (!error) return null;
  if (error.message.includes("Invalid login credentials")) return "Email or password is incorrect";
  if (error.message.includes("User already registered"))
    return "An account already exists for this email";
  if (error.message.includes("permission denied") || error.message.includes("row-level security"))
    return "Database access is not configured yet. Run the Supabase setup SQL.";
  return error.message;
}

function betStatus(status: string): Ticket["status"] {
  return status === "won" || status === "lost" || status === "cashed" ? status : "open";
}

function mapBet(row: DbBet): Ticket {
  const sels = Array.isArray(row.selections) ? (row.selections as Sel[]) : [];
  return {
    id: row.ticket_number ?? row.id.slice(0, 8),
    dbId: row.id,
    online: true,
    at: Date.parse(row.created_at),
    kind: row.kind === "jackpot" || row.kind === "virtual" ? row.kind : "sport",
    stake: Number(row.stake),
    sels,
    odds: Number(row.odds),
    pct: Number(row.bonus_pct ?? 0),
    potential: Number(row.potential),
    status: betStatus(row.status),
    payout: Number(row.payout ?? 0),
    free: !!row.free,
  };
}

function txType(type: string): Tx["type"] {
  if (type === "deposit") return "Deposit";
  if (type === "withdrawal") return "Withdrawal";
  if (type === "bet_placed") return "Bet";
  if (type === "bet_win") return "Bet Win";
  if (type === "cash_out") return "Cash Out";
  return "Bonus";
}

function mapTx(row: DbTransaction): Tx {
  return {
    id: row.id,
    at: Date.parse(row.created_at),
    type: txType(row.type),
    amount: Number(row.amount),
    note: row.note ?? row.method ?? row.type,
    status: row.status ?? "completed",
    ...(row.method ? { method: row.method } : {}),
  };
}

export function clearOnlineAccount() {
  syncVersion++;
  useApp.setState({ user: null, balance: 0, freeBet: 0, tickets: [], txs: [], accountError: null });
}

export async function syncOnlineAccount(account: User) {
  const version = ++syncVersion;
  useApp.setState({
    user: {
      id: account.id,
      email: account.email ?? "",
      phone: String(account.user_metadata["phone"] ?? ""),
    },
    accountError: null,
  });
  try {
    const { data: profileDataInitial, error: profileError } = await supabase
      .from("profiles")
      .select("id,email,phone,balance,free_bet")
      .eq("id", account.id)
      .maybeSingle();
    if (profileError) throw profileError;
    let profileData = profileDataInitial;
    if (!profileData) {
      const { error } = await supabase.from("profiles").insert({
        id: account.id,
        email: account.email ?? "",
        phone: String(account.user_metadata["phone"] ?? ""),
      });
      if (error) throw error;
      const created = await supabase
        .from("profiles")
        .select("id,email,phone,balance,free_bet")
        .eq("id", account.id)
        .single();
      if (created.error) throw created.error;
      profileData = created.data;
    }
    const [bets, transactions] = await Promise.all([
      supabase
        .from("bets")
        .select(
          "id,ticket_number,kind,stake,odds,bonus_pct,potential,payout,status,selections,free,created_at",
        )
        .eq("user_id", account.id)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("transactions")
        .select("id,type,amount,status,method,note,created_at")
        .eq("user_id", account.id)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    if (bets.error) throw bets.error;
    if (transactions.error) throw transactions.error;
    if (version !== syncVersion) return;
    const profile = profileData as DbProfile;
    useApp.setState({
      user: {
        id: account.id,
        email: profile.email ?? account.email ?? "",
        phone: profile.phone ?? "",
      },
      balance: Number(profile.balance),
      freeBet: Number(profile.free_bet ?? 0),
      tickets: ((bets.data ?? []) as DbBet[]).map(mapBet),
      txs: ((transactions.data ?? []) as DbTransaction[]).map(mapTx),
      accountError: null,
    });
  } catch (error) {
    if (version !== syncVersion) return;
    const text = message(error as { message: string }) ?? "Could not load your account";
    useApp.setState({ balance: 0, freeBet: 0, tickets: [], txs: [], accountError: text });
  }
}

export async function refreshOnlineAccount() {
  const { data, error } = await supabase.auth.getUser();
  if (!error && data.user) await syncOnlineAccount(data.user);
}

/** One auth listener and one account realtime channel for the whole app. */
export function useOnlineAccount() {
  useEffect(() => {
    let channel: RealtimeChannel | null = null;
    let refreshTimer: number | undefined;
    let stopped = false;
    const attach = (account: User) => {
      if (channel) void supabase.removeChannel(channel);
      void syncOnlineAccount(account);
      let wasSubscribed = false;
      const refresh = () => {
        if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => void syncOnlineAccount(account), 250);
      };
      channel = supabase
        .channel(`account-${account.id}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${account.id}` },
          refresh,
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "bets", filter: `user_id=eq.${account.id}` },
          refresh,
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "transactions",
            filter: `user_id=eq.${account.id}`,
          },
          refresh,
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            if (wasSubscribed) refresh();
            wasSubscribed = true;
          }
        });
    };
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      window.setTimeout(() => {
        if (stopped) return;
        if (session?.user) attach(session.user);
        else {
          if (channel) void supabase.removeChannel(channel);
          channel = null;
          clearOnlineAccount();
        }
      }, 0);
    });
    void supabase.auth.getSession().then(({ data }) => {
      if (!stopped && data.session?.user) attach(data.session.user);
    });
    return () => {
      stopped = true;
      subscription.unsubscribe();
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);
}

export async function signInOnline(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  return message(error);
}

export async function signUpOnline(email: string, password: string, phone: string) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { emailRedirectTo: window.location.origin, data: { phone } },
  });
  if (error) return { error: message(error), confirmation: false };
  return { error: null, confirmation: !data.session };
}

export async function signOutOnline() {
  clearOnlineAccount();
  const { error } = await supabase.auth.signOut();
  return message(error);
}

export type BetInput = {
  stake: number;
  sels: Sel[];
  kind: Ticket["kind"];
  free?: boolean;
  jackpotPotential?: number;
};

export async function placeOnlineBet({ stake, sels, kind, free = false }: BetInput) {
  const account = useApp.getState().user;
  if (!account) {
    useApp.getState().setUi({ login: true });
    return { error: "Please log in to place a bet", ticket: null };
  }
  if (!sels.length) return { error: "Add a selection first", ticket: null };
  const invalidStake = betStakeError(stake, useApp.getState().balance, kind, free);
  if (invalidStake) return { error: invalidStake, ticket: null };
  const totals = slipTotals(
    stake,
    sels.map((s) => s.odd),
  );
  const { data, error } = await supabase.rpc("place_bet", {
    p_stake: stake,
    p_kind: kind,
    p_selections: sels,
    p_free: free,
  });
  if (error) return { error: message(error), ticket: null };
  await refreshOnlineAccount();
  const ticket = useApp.getState().tickets.find((t) => t.dbId === data) ?? null;
  return { error: null, ticket, totals };
}

export async function cashOutOnline(ticket: Ticket) {
  if (!ticket.dbId) return "This ticket cannot be cashed out";
  const { error } = await supabase.rpc("cash_out_bet", { p_bet_id: ticket.dbId });
  if (error) return message(error);
  await refreshOnlineAccount();
  return null;
}

export async function requestDeposit(amount: number, method: string, proofPath: string) {
  const account = useApp.getState().user;
  if (!account) {
    useApp.getState().setUi({ login: true });
    return "Please log in first";
  }
  const invalid = depositError(amount);
  if (invalid) return invalid;
  const { error } = await supabase.rpc("request_deposit", {
    p_amount: amount,
    p_method: method,
    p_proof_path: proofPath,
    p_phone: account.phone,
  });
  if (error) return message(error);
  await refreshOnlineAccount();
  return null;
}

export async function requestWithdrawal(amount: number, method: string, destination: string) {
  const account = useApp.getState().user;
  if (!account) {
    useApp.getState().setUi({ login: true });
    return "Please log in first";
  }
  const invalid = withdrawError(amount, useApp.getState().balance);
  if (invalid) return invalid;
  if (destination.trim().length < 9) return "Enter the receiving phone or account number";
  const { error } = await supabase.rpc("request_withdrawal", {
    p_amount: amount,
    p_method: method,
    p_destination: destination.trim(),
  });
  if (error) return message(error);
  await refreshOnlineAccount();
  return null;
}
