import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Page, Seg, btnGold, btnPrimary, card, inputCls } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { requestDeposit, requestWithdrawal } from "@/lib/online";
import {
  DEPOSIT_MAX,
  DEPOSIT_MIN,
  PAYMENT_METHODS,
  RECEIVING_ACCOUNTS,
  WITHDRAW_MAX,
  WITHDRAW_MIN,
  depositError,
  fmt,
} from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/wallet")({
  validateSearch: z.object({ tab: z.string().default("deposit").catch("deposit") }),
  head: () =>
    seo(
      "Wallet",
      "Request ETB deposits with Telebirr, CBE or Bank of Abyssinia, upload your payment screenshot, withdraw and review your real transaction history.",
    ),
  component: WalletPage,
});

const TABS = ["deposit", "withdraw", "history"] as const;
type Tab = (typeof TABS)[number];
type Method = (typeof PAYMENT_METHODS)[number];
const TAB_LABEL: Record<Tab, string> = {
  deposit: "Deposit",
  withdraw: "Withdraw",
  history: "History",
};

function PaymentMark({ method }: { method: Method }) {
  const style =
    method === "Telebirr"
      ? { background: "#16a34a", color: "#ffffff" }
      : method === "CBE"
        ? { background: "#6d3baa", color: "#f4cf45" }
        : { background: "#f5c543", color: "#202020" };
  return (
    <span
      className="flex min-h-11 w-full flex-col items-center justify-center rounded-md px-2 text-center leading-tight"
      style={style}
    >
      <b className={method === "Telebirr" ? "text-lg lowercase italic" : "text-lg font-black"}>
        {method === "Telebirr" ? "telebirr" : method === "CBE" ? "CBE" : "BoA"}
      </b>
      <span className="text-[9px] font-semibold">
        {method === "Telebirr"
          ? "ቴሌብር"
          : method === "CBE"
            ? "Commercial Bank of Ethiopia"
            : "Bank of Abyssinia"}
      </span>
    </span>
  );
}

function WalletPage() {
  const t = useT();
  const navigate = useNavigate({ from: "/wallet" });
  const search = Route.useSearch();
  const tab: Tab = TABS.includes(search.tab as Tab) ? (search.tab as Tab) : "deposit";
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<Method>(PAYMENT_METHODS[0]);
  const [destination, setDestination] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [proofKey, setProofKey] = useState(0);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const balance = useApp((s) => s.balance);
  const freeBet = useApp((s) => s.freeBet);
  const txs = useApp((s) => s.txs);
  const user = useApp((s) => s.user);
  const accountError = useApp((s) => s.accountError);
  const n = Number(amount) || 0;
  const setTab = (next: Tab) => {
    setNote(null);
    void navigate({ search: (prev) => ({ ...prev, tab: next }), replace: true });
  };
  const submit = async () => {
    if (!user) {
      useApp.getState().setUi({ login: true });
      return;
    }
    setBusy(true);
    setNote(null);
    if (tab === "deposit") {
      const invalid = depositError(n);
      if (invalid) {
        setBusy(false);
        return setNote({ ok: false, text: invalid });
      }
      if (!proof) {
        setBusy(false);
        return setNote({ ok: false, text: "Upload your payment screenshot" });
      }
      const extension =
        proof.type === "image/png" ? "png" : proof.type === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const uploaded = await supabase.storage
        .from("payment-proofs")
        .upload(path, proof, { contentType: proof.type, upsert: false });
      if (uploaded.error) {
        setBusy(false);
        return setNote({
          ok: false,
          text: uploaded.error.message.includes("Bucket not found")
            ? "Payment screenshot storage is not configured yet. Run the Supabase setup SQL."
            : uploaded.error.message,
        });
      }
      const error = await requestDeposit(n, method, path);
      setBusy(false);
      if (error) return setNote({ ok: false, text: error });
      setAmount("");
      setProof(null);
      setProofKey((x) => x + 1);
      return setNote({
        ok: true,
        text: t(
          "Done! Your payment screenshot has been received. Your balance will be credited shortly after review.",
        ),
      });
    }
    const error = await requestWithdrawal(n, method, destination);
    setBusy(false);
    setNote(
      error
        ? { ok: false, text: error }
        : { ok: true, text: t("Withdrawal request received. It is now awaiting review.") },
    );
    if (!error) {
      setAmount("");
      setDestination("");
    }
  };
  const accounts = RECEIVING_ACCOUNTS.filter((a) => a.method === method);
  return (
    <Page title={t("Wallet")}>
      <section className={`${card} p-4`}>
        <p className="text-xs text-muted-foreground">{t("Balance")}</p>
        <p className="text-3xl font-black tabular-nums text-primary" data-testid="wallet-balance">
          {fmt(balance)} <span className="text-base text-muted-foreground">ETB</span>
        </p>
        <p className="mt-1 text-sm">
          {t("Free Bet")}:{" "}
          <b className="text-gold" data-testid="free-bet">
            {fmt(freeBet)} ETB
          </b>
        </p>
      </section>
      {accountError && (
        <p role="alert" className={`${card} border-destructive p-3 text-sm text-destructive`}>
          {accountError}
        </p>
      )}
      {!user && (
        <section className={`${card} space-y-3 p-4 text-center`}>
          <p className="text-sm text-muted-foreground">
            {t("Sign in to deposit, withdraw and view your transaction history.")}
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
      <Seg items={TABS} value={tab} onChange={setTab} label={(x) => t(TAB_LABEL[x])} />
      {tab !== "history" && (
        <>
          <section className={`${card} space-y-3 p-4`}>
            <h2 className="font-bold">{t("Choose payment method")}</h2>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={method === m}
                  onClick={() => {
                    setMethod(m);
                    setNote(null);
                  }}
                  className={cn(
                    "tap rounded-lg border p-1",
                    method === m ? "border-primary shadow-neon" : "border-border",
                  )}
                >
                  <PaymentMark method={m} />
                </button>
              ))}
            </div>
          </section>
          {tab === "deposit" && (
            <section aria-labelledby="recv" className={`${card} space-y-3 p-4`}>
              <h2 id="recv" className="font-bold">
                {t("Official receiving accounts")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t(
                  "Send your deposit to one of these accounts, then upload the payment screenshot below.",
                )}
              </p>
              {accounts.map((a) => (
                <div
                  key={a.number}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border bg-surface p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs text-muted-foreground">
                      {a.bank} · {a.name}
                    </p>
                    <p className="text-lg font-black tabular-nums tracking-wide text-primary">
                      {a.number}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Copy ${a.number}`}
                    className="tap h-11 shrink-0 rounded-lg border bg-secondary px-4 text-sm font-bold"
                    onClick={() => {
                      void navigator.clipboard?.writeText(a.number);
                      useApp.getState().toast("info", t("Copied!"), `${a.bank}: ${a.number}`);
                    }}
                  >
                    {t("Copy")}
                  </button>
                </div>
              ))}
            </section>
          )}
          <section className={`${card} space-y-3 p-4`}>
            <div>
              <label htmlFor="w-amount" className="mb-1 block text-sm text-muted-foreground">
                {t("Amount")} (ETB)
              </label>
              <input
                id="w-amount"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                className={inputCls + " text-lg font-bold"}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {tab === "deposit"
                  ? `Min ${DEPOSIT_MIN} ETB · Max ${DEPOSIT_MAX.toLocaleString("en-US")} ETB`
                  : `Min ${WITHDRAW_MIN} ETB · Max ${WITHDRAW_MAX.toLocaleString("en-US")} ETB`}
              </p>
              {tab === "deposit" && (
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[100, 500, 1000, 5000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setAmount(String(v))}
                      className="tap h-10 rounded-md border bg-surface text-sm font-semibold"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {tab === "withdraw" && (
              <div>
                <label htmlFor="w-destination" className="mb-1 block text-sm text-muted-foreground">
                  {t("Receiving phone or account number")}
                </label>
                <input
                  id="w-destination"
                  inputMode="numeric"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="09… / account number"
                  className={inputCls}
                />
              </div>
            )}
            {tab === "deposit" && (
              <div>
                <label
                  htmlFor="w-proof"
                  className="mb-1 block text-sm font-medium text-muted-foreground"
                >
                  {t("Upload Payment Screenshot")}
                </label>
                <input
                  key={proofKey}
                  id="w-proof"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    setProof(e.target.files?.[0] ?? null);
                    setNote(null);
                  }}
                  className="w-full rounded-lg border border-dashed bg-surface p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:font-bold file:text-primary-foreground"
                />
                {proof && <p className="mt-1 truncate text-xs text-primary">✓ {proof.name}</p>}
              </div>
            )}
            {note && (
              <p
                role={note.ok ? "status" : "alert"}
                className={cn(
                  "rounded-lg border p-3 text-sm font-medium",
                  note.ok
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-destructive text-destructive",
                )}
              >
                {note.text}
              </p>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit()}
              className={(tab === "deposit" ? btnGold : btnPrimary) + " w-full"}
            >
              {busy
                ? t("Please wait…")
                : tab === "deposit"
                  ? t("Submit deposit")
                  : t("Request withdrawal")}
            </button>
          </section>
        </>
      )}
      {user && tab === "history" && (
        <section className={`${card} divide-y`}>
          {!txs.length && (
            <p className="p-6 text-center text-muted-foreground">{t("No transactions yet.")}</p>
          )}
          {txs.map((x) => (
            <div key={x.id} className="flex items-center gap-3 p-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-bold">
                  {t(x.type)}{" "}
                  {x.status === "pending" && (
                    <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] text-gold">
                      {t("Pending review")}
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {x.method ? `${x.method} · ` : ""}
                  {x.note} ·{" "}
                  {new Date(x.at).toLocaleString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <b
                className={cn(
                  "tabular-nums",
                  x.type === "Bonus"
                    ? "text-gold"
                    : x.amount >= 0
                      ? "text-primary"
                      : "text-destructive",
                )}
              >
                {x.amount >= 0 ? "+" : ""}
                {fmt(x.amount)}
              </b>
            </div>
          ))}
        </section>
      )}
    </Page>
  );
}
