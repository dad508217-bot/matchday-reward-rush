import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Seg, btnGold, btnPrimary, card, inputCls } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { DEPOSIT_MAX, DEPOSIT_MIN, METHODS, WITHDRAW_MAX, WITHDRAW_MIN, fmt } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/wallet")({
  head: () => seo("Wallet", "Deposit and withdraw ETB with Telebirr, CBE Birr, Chapa, Amole and M-Pesa, send money to friends, redeem promo codes and see your transaction history."),
  component: WalletPage,
});

const TABS = ["Deposit", "Withdraw", "Send Money", "Promo Code", "History"] as const;

function WalletPage() {
  const t = useT();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Deposit");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<string>(METHODS[0]);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const balance = useApp((s) => s.balance);
  const freeBet = useApp((s) => s.freeBet);
  const txs = useApp((s) => s.txs);
  const n = Number(amount) || 0;
  const done = (err: string | null, ok: string) => {
    setNote(err ? { ok: false, text: err } : { ok: true, text: ok });
    if (!err) { setAmount(""); setCode(""); }
  };
  const submit = () => {
    const s = useApp.getState();
    if (tab === "Deposit") done(s.deposit(n, method), `${fmt(n)} ETB deposited via ${method}`);
    else if (tab === "Withdraw") done(s.withdraw(n, method), `${fmt(n)} ETB withdrawal sent to ${method}`);
    else if (tab === "Send Money") done(s.transfer(phone, n), `${fmt(n)} ETB sent to +251 ${phone}`);
    else done(s.redeem(code), "Free Bet credited to your wallet");
  };
  const money = tab === "Deposit" || tab === "Withdraw" || tab === "Send Money";
  return (
    <Page title={t("Wallet")}>
      <section className={`${card} p-4`}>
        <p className="text-xs text-muted-foreground">{t("Balance")}</p>
        <p className="text-3xl font-black tabular-nums text-primary" data-testid="wallet-balance">{fmt(balance)} <span className="text-base text-muted-foreground">ETB</span></p>
        <p className="mt-1 text-sm">{t("Free Bet")}: <b className="text-gold" data-testid="free-bet">{fmt(freeBet)} ETB</b></p>
      </section>
      <Seg items={TABS} value={tab} onChange={(v) => { setTab(v); setNote(null); }} />
      {tab !== "History" && (
        <section className={`${card} space-y-3 p-4`}>
          {(tab === "Deposit" || tab === "Withdraw") && (
            <div className="grid grid-cols-2 gap-2">
              {METHODS.map((m) => (
                <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={cn("tap h-12 rounded-lg border text-sm font-bold last:odd:col-span-2", method === m ? "border-primary bg-primary/15 text-primary" : "bg-surface")}>{m}</button>
              ))}
            </div>
          )}
          {tab === "Send Money" && (
            <div>
              <label htmlFor="w-phone" className="mb-1 block text-sm text-muted-foreground">Friend's number</label>
              <div className="flex gap-2">
                <span className="grid h-12 shrink-0 place-items-center rounded-lg border bg-secondary px-3 font-bold">+251</span>
                <input id="w-phone" inputMode="numeric" maxLength={9} placeholder="9XX XXX XXX" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className={inputCls} />
              </div>
            </div>
          )}
          {money && (
            <div>
              <label htmlFor="w-amount" className="mb-1 block text-sm text-muted-foreground">Amount (ETB)</label>
              <input id="w-amount" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} className={inputCls + " text-lg font-bold"} />
              <p className="mt-1 text-xs text-muted-foreground">
                {tab === "Deposit" ? `Min ${DEPOSIT_MIN} ETB · Max ${DEPOSIT_MAX.toLocaleString("en-US")} ETB` : tab === "Withdraw" ? `Min ${WITHDRAW_MIN} ETB · Max ${WITHDRAW_MAX.toLocaleString("en-US")} ETB` : "Min 10 ETB"}
              </p>
              {tab === "Deposit" && (
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[100, 500, 1000, 5000].map((v) => <button key={v} type="button" onClick={() => setAmount(String(v))} className="tap h-10 rounded-md border bg-surface text-sm font-semibold">{v}</button>)}
                </div>
              )}
            </div>
          )}
          {tab === "Promo Code" && (
            <div>
              <label htmlFor="w-code" className="mb-1 block text-sm text-muted-foreground">{t("Promo Code")}</label>
              <input id="w-code" placeholder="433WIN" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={inputCls + " font-bold uppercase tracking-widest"} />
              <p className="mt-1 text-xs text-muted-foreground">Enter a promo or voucher code to claim instant Free Bet credits.</p>
            </div>
          )}
          {note && <p role={note.ok ? "status" : "alert"} className={cn("rounded-lg border p-3 text-sm font-medium", note.ok ? "border-primary text-primary" : "border-destructive text-destructive")}>{note.text}</p>}
          <button type="button" onClick={submit} className={(tab === "Promo Code" ? btnGold : btnPrimary) + " w-full"}>
            {tab === "Deposit" ? t("Deposit") : tab === "Withdraw" ? t("Withdraw") : tab === "Send Money" ? t("Send") : t("Redeem")}
          </button>
        </section>
      )}
      {tab === "History" && (
        <section className={`${card} divide-y`}>
          {!txs.length && <p className="p-6 text-center text-muted-foreground">No transactions yet.</p>}
          {txs.map((x) => (
            <div key={x.id} className="flex items-center gap-3 p-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{x.type}</p>
                <p className="truncate text-xs text-muted-foreground">{x.note} · {new Date(x.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
              </div>
              <b className={cn("tabular-nums", x.type === "Bonus" ? "text-gold" : x.amount >= 0 ? "text-primary" : "text-destructive")}>{x.amount >= 0 ? "+" : ""}{fmt(x.amount)}</b>
            </div>
          ))}
        </section>
      )}
    </Page>
  );
}
