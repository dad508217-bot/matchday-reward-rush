import { useEffect } from "react";
import { settleFootballBets } from "./odds.functions";
import { refreshOnlineAccount } from "./online";
import { useApp } from "./store";

/**
 * Rehydrates device preferences and asks the server to refresh official scores.
 * Only Supabase may settle a ticket or change a real wallet balance.
 */
export function useEngine() {
  useEffect(() => {
    void useApp.persist.rehydrate();
    let stopped = false;
    const settle = async () => {
      const before = new Map(useApp.getState().tickets.map((t) => [t.id, t.status]));
      const result = await settleFootballBets();
      if (stopped || result.settled < 1) return;
      await refreshOnlineAccount();
      if (stopped) return;
      const state = useApp.getState();
      for (const ticket of state.tickets) {
        if (before.get(ticket.id) === "open" && ticket.status === "won") {
          state.toast(
            "win",
            "Ticket Won! 🎉",
            `#${ticket.id} paid ${ticket.payout.toFixed(2)} ETB`,
          );
          state.notify("Ticket Won!", `#${ticket.id} paid ${ticket.payout.toFixed(2)} ETB`);
        }
      }
    };
    void settle();
    const id = window.setInterval(() => void settle(), 60_000);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
  }, []);
}
