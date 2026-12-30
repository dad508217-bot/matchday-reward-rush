import { createFileRoute } from "@tanstack/react-router";
import { Share2 } from "lucide-react";
import { useState } from "react";
import { TopBar } from "@/components/app/Shell";
import { Seg, Sheet, btnGhost, btnGold, btnPrimary, card, inputCls } from "@/components/app/ui";
import { useL, useT } from "@/lib/i18n";
import { fmt } from "@/lib/rules";
import { cashOutOnline } from "@/lib/online";
import { seo } from "@/lib/seo";
import { cashValue, useApp, type Ticket } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/my-bets")({
  head: () =>
    seo(
      "My Bets",
      "Track your open, won and lost tickets, cash out early, check a ticket ID and share your wins.",
    ),
  component: MyBets,
});

const TABS = ["All", "Open", "Won", "Lost"] as const;
const LABEL = { open: "Open", won: "Won", lost: "Lost", cashed: "Cashed Out" } as const;
const tone = (s: Ticket["status"]) =>
  s === "won"
    ? "bg-primary text-primary-foreground"
    : s === "lost"
      ? "bg-destructive text-destructive-foreground"
      : s === "cashed"
        ? "bg-gold text-gold-foreground"
        : "bg-secondary";

function ShareCard({ tk, onClose }: { tk: Ticket | null; onClose: () => void }) {
  if (!tk)
    return (
      <Sheet open={false} onClose={onClose} title="">
        {null}
      </Sheet>
    );
  const text = `🏆 I just won ${fmt(tk.payout)} ETB on 4-3-3 BET!\nTicket #${tk.id} · Odds ${tk.odds.toFixed(2)} · Stake ${fmt(tk.stake)} ETB\n${tk.sels.map((s) => `✅ ${s.title} - ${s.label}`).join("\n")}`;
  const url = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <Sheet open onClose={onClose} title="Share Win">
      <div
        data-testid="share-card"
        className="relative overflow-hidden rounded-2xl border border-gold bg-card-grad p-5 text-center shadow-gold"
      >
        <p className="neon-text text-3xl font-black italic">4-3-3</p>
        <p className="gold-text text-xs font-black tracking-[0.4em]">BET</p>
        <p className="mt-4 text-sm uppercase tracking-widest text-muted-foreground">Winning Slip</p>
        <p className="gold-text text-4xl font-black tabular-nums">{fmt(tk.payout)} ETB</p>
        <div className="mt-4 space-y-1 border-y py-3 text-left text-xs">
          {tk.sels.map((s) => (
            <p key={s.key} className="truncate">
              ✅ <b>{s.title}</b> · {s.label}
            </p>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 text-xs">
          <p>
            <span className="block text-muted-foreground">Stake</span>
            <b>{fmt(tk.stake)}</b>
          </p>
          <p>
            <span className="block text-muted-foreground">Odds</span>
            <b>{tk.odds.toFixed(2)}</b>
          </p>
          <p>
            <span className="block text-muted-foreground">Ticket</span>
            <b>#{tk.id}</b>
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <a
          className={btnPrimary}
          target="_blank"
          rel="noreferrer"
          href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`}
        >
          Telegram
        </a>
        <a
          className={btnPrimary}
          target="_blank"
          rel="noreferrer"
          href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
        >
          WhatsApp
        </a>
      </div>
      <button
        type="button"
        className={btnGhost + " mt-2 w-full"}
        onClick={() => {
          void navigator.clipboard?.writeText(`${text}\n${url}`);
          useApp.getState().toast("info", "Copied", "Paste it anywhere to share your win");
        }}
      >
        Copy text
      </button>
    </Sheet>
  );
}

function MyBets() {
  const t = useT();
  const l = useL();
  const [openIds, setOpenIds] = useState<string[]>([]);
  const tickets = useApp((s) => s.tickets);
  const user = useApp((s) => s.user);
  const accountError = useApp((s) => s.accountError);
  const [cashing, setCashing] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [q, setQ] = useState("");
  const [checked, setChecked] = useState<Ticket | "none" | null>(null);
  const [share, setShare] = useState<Ticket | null>(null);
  const list = tickets.filter(
    (x) =>
      tab === "All" ||
      (tab === "Open"
        ? x.status === "open"
        : tab === "Won"
          ? x.status === "won" || x.status === "cashed"
          : x.status === "lost"),
  );
  const check = () => {
    const k = q.trim().replace(/^#/, "");
    setChecked(tickets.find((x) => x.id === k) ?? "none");
  };
  return (
    <div className="pb-36">
      <TopBar />
      <main className="space-y-4 p-4">
        {!user && (
          <section className={`${card} space-y-3 p-5 text-center`}>
            <p className="text-sm text-muted-foreground">
              {t("Sign in to see your active and past tickets.")}
            </p>
            <button
              type="button"
              className={btnPrimary + " w-full"}
              onClick={() => useApp.getState().setUi({ login: true })}
            >
              {t("Login / Register")}
            </button>
          </section>
        )}
        {accountError && (
          <p role="alert" className={`${card} border-destructive p-3 text-sm text-destructive`}>
            {accountError}
          </p>
        )}
        {user && (
          <section className={`${card} p-3`}>
            <h2 className="mb-2 text-sm font-bold">{t("Check Ticket")}</h2>
            <div className="flex gap-2">
              <input
                aria-label="Ticket ID"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="433-123456"
                className={inputCls}
              />
              <button type="button" onClick={check} className={btnGhost + " h-12 shrink-0"}>
                {t("Check")}
              </button>
            </div>
            {checked === "none" && (
              <p role="status" className="mt-2 text-sm text-destructive">
                No ticket found with this ID.
              </p>
            )}
            {checked && checked !== "none" && (
              <p role="status" className="mt-2 flex items-center gap-2 text-sm">
                Ticket #{checked.id}:{" "}
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-black",
                    tone(checked.status),
                  )}
                >
                  {t(LABEL[checked.status])}
                </span>
                <span className="text-muted-foreground">
                  {fmt(checked.status === "open" ? checked.potential : checked.payout)} ETB
                </span>
              </p>
            )}
          </section>
        )}
        {user && <Seg items={TABS} value={tab} onChange={setTab} />}
        {user && !list.length && (
          <p className="py-10 text-center text-muted-foreground">{t("No bets yet")}</p>
        )}
        {list.map((tk) => {
          const cv = cashValue(tk);
          const all = openIds.includes(tk.id);
          const more = tk.sels.length - 6;
          return (
            <article key={tk.id} className={`${card} p-3`}>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-bold">
                  #{tk.id}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    {tk.kind === "jackpot"
                      ? `${t("Jackpot")} (${tk.sels.length})`
                      : tk.sels.length > 1
                        ? `${t("Multi")} (${tk.sels.length})`
                        : t("Single")}
                    {tk.free ? " · Free Bet" : ""}
                  </span>
                </span>
                <span
                  className={cn("rounded-full px-2.5 py-0.5 text-xs font-black", tone(tk.status))}
                >
                  {t(LABEL[tk.status])}
                </span>
              </div>
              <ul className="mt-2 space-y-1 border-y py-2 text-xs">
                {(all ? tk.sels : tk.sels.slice(0, 6)).map((s) => (
                  <li key={s.key} className="flex gap-2">
                    <span>{s.res === "won" ? "✅" : s.res === "lost" ? "❌" : "⏳"}</span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate">{s.title}</b>
                      <span className="block truncate text-muted-foreground">{s.label}</span>
                    </span>
                    {tk.kind === "jackpot" ? (
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {s.ko ? l.ko(s.ko[0], s.ko[1]) : "- : -"}
                      </span>
                    ) : (
                      <b className="tabular-nums">{s.odd.toFixed(2)}</b>
                    )}
                  </li>
                ))}
                {more > 0 && (
                  <li>
                    <button
                      type="button"
                      aria-expanded={all}
                      onClick={() =>
                        setOpenIds((x) => (all ? x.filter((i) => i !== tk.id) : [...x, tk.id]))
                      }
                      className="tap flex h-10 w-full items-center justify-center rounded-md border bg-surface font-semibold text-primary"
                    >
                      {all ? t("Show less") : `+${more} ${t("more matches")}`}
                    </button>
                  </li>
                )}
              </ul>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {t("Stake")} <b className="text-foreground">{fmt(tk.stake)}</b>
                </span>
                <span className="text-muted-foreground">
                  {tk.status === "open" ? t("Potential Win") : t("Payout")}{" "}
                  <b className="text-primary">
                    {fmt(tk.status === "open" ? tk.potential : tk.payout)} ETB
                  </b>
                </span>
              </div>
              {cv > 0 && (
                <button
                  type="button"
                  disabled={cashing === tk.id}
                  onClick={() => {
                    setCashing(tk.id);
                    void cashOutOnline(tk).then((error) => {
                      setCashing(null);
                      if (error) useApp.getState().toast("error", error);
                      else
                        useApp
                          .getState()
                          .toast("win", "Cashed out", `${fmt(cv)} ETB added to your wallet`);
                    });
                  }}
                  className={btnPrimary + " mt-3 w-full"}
                >
                  {cashing === tk.id ? t("Please wait…") : `${t("CASH OUT")} (${fmt(cv)} ETB)`}
                </button>
              )}
              {tk.status === "won" && (
                <button
                  type="button"
                  onClick={() => setShare(tk)}
                  className={btnGold + " mt-3 w-full"}
                >
                  <Share2 className="size-4" /> {t("Share Win")}
                </button>
              )}
            </article>
          );
        })}
      </main>
      <ShareCard tk={share} onClose={() => setShare(null)} />
    </div>
  );
}
