import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Copy, LoaderCircle, ScanLine, ShieldCheck, Upload } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { z } from "zod";
import { Page, Seg, btnGold, btnPrimary, card, inputCls } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { recognizeReceipt, verifyReceiptText, type ReceiptCheck } from "@/lib/ocr";
import { requestWithdrawal } from "@/lib/online";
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
      "Deposit ETB with Telebirr, M-Pesa or CBE, upload a receipt for instant OCR verification, withdraw and review your transactions.",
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
const WITHDRAW_METHODS = ["Telebirr", "CBE Birr", "Chapa", "Amole", "M-Pesa"] as const;

/** Stylised payment-brand marks, drawn locally so they work offline. */
function PaymentLogo({ method }: { method: Method }) {
  if (method === "Telebirr")
    return (
      <svg viewBox="0 0 96 64" className="h-14 w-full" role="img" aria-label="Telebirr logo">
        <defs>
          <linearGradient id="tb-bg" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#1dd75b" />
            <stop offset="1" stopColor="#087a35" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="92" height="60" rx="16" fill="url(#tb-bg)" />
        <circle cx="27" cy="32" r="15" fill="#fff" opacity=".16" />
        <path d="M18 31c6-9 15-9 21-2-3 8-11 12-18 7 4-2 8-6 11-10-6 1-10 4-14 5Z" fill="#fff" />
        <text x="46" y="39" fill="#fff" fontSize="17" fontWeight="900" fontStyle="italic">
          telebirr
        </text>
      </svg>
    );
  if (method === "M-Pesa")
    return (
      <svg viewBox="0 0 96 64" className="h-14 w-full" role="img" aria-label="M-Pesa logo">
        <defs>
          <linearGradient id="mp-bg" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#00c853" />
            <stop offset="1" stopColor="#008a3d" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="92" height="60" rx="16" fill="url(#mp-bg)" />
        <rect x="2" y="43" width="92" height="19" rx="8" fill="#e53935" opacity=".9" />
        <rect x="2" y="43" width="92" height="19" fill="#e53935" />
        <text x="48" y="34" textAnchor="middle" fill="#fff" fontSize="17" fontWeight="900">
          M-PESA
        </text>
        <text x="48" y="56" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="700">
          Safaricom
        </text>
      </svg>
    );
  return (
    <svg viewBox="0 0 96 64" className="h-14 w-full" role="img" aria-label="CBE logo">
      <defs>
        <linearGradient id="cbe-bg" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#7b2ea8" />
          <stop offset="1" stopColor="#421364" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="92" height="60" rx="16" fill="url(#cbe-bg)" />
      <circle cx="48" cy="27" r="12" fill="#f5c542" />
      <path d="M39 29h18M42 24h12M48 16v20" stroke="#421364" strokeWidth="3" />
      <text x="48" y="56" textAnchor="middle" fill="#f5c542" fontSize="11" fontWeight="900">
        CBE
      </text>
    </svg>
  );
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  }
}

function Chip({ ok, label, pending }: { ok: boolean; label: string; pending?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-bold",
        pending
          ? "border-gold/40 bg-gold/10 text-gold"
          : ok
            ? "border-primary/50 bg-primary/10 text-primary"
            : "border-destructive/50 bg-destructive/10 text-destructive",
      )}
    >
      {pending ? "…" : ok ? "✓" : "✕"} {label}
    </span>
  );
}

function WalletPage() {
  const t = useT();
  const navigate = useNavigate({ from: "/wallet" });
  const search = Route.useSearch();
  const tab: Tab = TABS.includes(search.tab as Tab) ? (search.tab as Tab) : "deposit";
  const [method, setMethod] = useState<Method | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [proof, setProof] = useState<File | null>(null);
  const [ocrText, setOcrText] = useState("");
  const [check, setCheck] = useState<ReceiptCheck | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [wAmount, setWAmount] = useState("");
  const [wMethod, setWMethod] = useState<(typeof WITHDRAW_METHODS)[number]>(WITHDRAW_METHODS[0]);
  const [destination, setDestination] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const balance = useApp((s) => s.balance);
  const freeBet = useApp((s) => s.freeBet);
  const txs = useApp((s) => s.txs);
  const user = useApp((s) => s.user);
  const accountError = useApp((s) => s.accountError);

  const selectedAccount = RECEIVING_ACCOUNTS.find((a) => a.method === method);
  const setTab = (next: Tab) => {
    setNote(null);
    void navigate({ search: (prev) => ({ ...prev, tab: next }), replace: true });
  };

  const pickMethod = (m: Method) => {
    setMethod(m);
    setCheck(null);
    setNote(null);
    setOcrText("");
    if (proof) void verifyFile(proof, m);
  };

  const doCopy = async (value: string, key: string) => {
    const ok = await copyText(value);
    if (ok) {
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1600);
    }
  };

  async function verifyFile(file: File, m: Method | null) {
    if (!m) {
      setNote({ ok: false, text: "Select a deposit account logo first" });
      return;
    }
    setBusy(true);
    setProgress(0);
    setNote(null);
    setCheck(null);
    try {
      const text = await recognizeReceipt(file, setProgress);
      setOcrText(text);
      const result = verifyReceiptText(text, m);
      setCheck(result);
      if (!result.ok) {
        setNote({ ok: false, text: result.reason });
        return;
      }
      const state = useApp.getState();
      if (!state.user) {
        setNote({
          ok: false,
          text: `Receipt verified for ${fmt(result.amount ?? 0)} ETB. Please log in to credit your wallet.`,
        });
        state.setUi({ login: true });
        return;
      }
      const error = state.deposit(result.amount!, m);
      if (error) {
        setNote({ ok: false, text: error });
        return;
      }
      result.ok = true;
      setNote({
        ok: true,
        text: `Receipt verified! ${fmt(result.amount!)} ETB credited instantly to your wallet.`,
      });
      state.toast("win", "Deposit verified", `${fmt(result.amount!)} ETB added via ${m}`);
      state.notify(
        "AI receipt verification passed",
        `${fmt(result.amount!)} ETB credited via ${m}`,
      );
    } catch (err) {
      setNote({
        ok: false,
        text: err instanceof Error ? err.message : "OCR failed. Upload a clearer receipt image.",
      });
    } finally {
      setBusy(false);
    }
  }

  const submitWithdraw = async () => {
    if (!user) {
      useApp.getState().setUi({ login: true });
      return;
    }
    const n = Number(wAmount) || 0;
    setBusy(true);
    setNote(null);
    const local = useApp.getState().withdraw(n, wMethod);
    if (local) {
      setBusy(false);
      return setNote({ ok: false, text: local });
    }
    await requestWithdrawal(n, wMethod, destination).catch(() => undefined);
    setBusy(false);
    setNote({ ok: true, text: "Withdrawal request submitted" });
    setWAmount("");
  };

  let body: ReactNode;
  if (!user && tab === "history") {
    body = (
      <section className={`${card} p-6 text-center`}>
        <p className="text-muted-foreground">{t("Log in to view your wallet.")}</p>
        {accountError && <p className="mt-2 text-sm text-destructive">{accountError}</p>}
        <button
          type="button"
          onClick={() => useApp.getState().setUi({ login: true })}
          className={`${btnGold} mt-4 w-full`}
        >
          {t("Login / Register")}
        </button>
      </section>
    );
  } else if (tab === "deposit") {
    body = (
      <>
        <section className="relative overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-br from-[#1b140a] via-card to-[#0b1020] p-4 shadow-gold">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
            {t("Official deposit accounts")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Tap a logo to reveal the verified receiving account and send ETB.")}
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                aria-label={`Select ${m}`}
                aria-pressed={method === m}
                onClick={() => pickMethod(m)}
                data-testid={`method-${m}`}
                className={cn(
                  "tap rounded-xl border p-1.5 transition",
                  method === m
                    ? "border-gold bg-gold/10 shadow-gold ring-2 ring-gold/40"
                    : "border-border bg-surface/70 hover:border-gold/40",
                )}
              >
                <PaymentLogo method={m} />
              </button>
            ))}
          </div>
        </section>

        {selectedAccount && (
          <section
            className="anim-page space-y-3 rounded-2xl border border-primary/40 bg-card/90 p-4 shadow-neon"
            data-testid="account-details"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">
                  {t("Deposit to")}
                </p>
                <h2 className="text-lg font-black gold-text">{selectedAccount.bank}</h2>
              </div>
              <ShieldCheck className="size-6 text-primary" />
            </div>
            {[
              { key: "number", label: "Account Number", value: selectedAccount.number },
              { key: "name", label: "Account Name", value: selectedAccount.name },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center gap-2 rounded-xl border bg-surface/80 p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t(row.label)}
                  </p>
                  <p className="truncate font-mono text-base font-black tabular-nums text-foreground">
                    {row.value}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void doCopy(row.value, row.key)}
                  aria-label={`Copy ${row.label}`}
                  className="tap inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-gold-grad px-3 text-xs font-black text-gold-foreground"
                >
                  <Copy className="size-4" />
                  {copied === row.key ? t("Copied") : t("Copy")}
                </button>
              </div>
            ))}
          </section>
        )}

        <section className="space-y-3 rounded-2xl border border-primary/25 bg-card/80 p-4">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-primary/15 text-primary">
              <ScanLine className="size-5" />
            </span>
            <div>
              <h2 className="font-black">{t("AI Receipt Verification")}</h2>
              <p className="text-xs text-muted-foreground">
                {t("Upload your payment screenshot — OCR verifies name, account and amount.")}
              </p>
            </div>
          </div>
          <input
            ref={inputRef}
            data-testid="receipt-upload"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setProof(file);
              setCheck(null);
              setNote(null);
              setOcrText("");
              if (file) void verifyFile(file, method);
            }}
            className={cn(
              inputCls,
              "file:mr-3 file:rounded-md file:border-0 file:bg-gold-grad file:px-3 file:py-2 file:font-black file:text-gold-foreground",
            )}
          />
          {proof && (
            <p className="truncate text-xs text-primary">
              <Upload className="mr-1 inline size-3.5" /> {proof.name}
            </p>
          )}
          {busy && (
            <div className="space-y-1.5 rounded-xl border border-gold/30 bg-gold/5 p-3">
              <p className="flex items-center gap-2 text-sm font-bold text-gold">
                <LoaderCircle className="size-4 animate-spin" />
                {t("OCR scanning receipt")}… {progress}%
              </p>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full bg-gold-grad transition-all"
                  style={{ width: `${Math.max(8, progress)}%` }}
                />
              </div>
            </div>
          )}
          {check && (
            <div className="space-y-2 rounded-xl border bg-surface/70 p-3">
              <div className="flex flex-wrap gap-2">
                <Chip ok={check.name} label={t("Recipient name")} />
                <Chip ok={check.account} label={t("Account number")} />
                <Chip
                  ok={check.amount !== null}
                  label={`${t("Amount")} ${check.amount ? fmt(check.amount) : ""}`}
                />
              </div>
              {ocrText && (
                <details className="text-xs text-muted-foreground">
                  <summary className="cursor-pointer font-semibold">{t("View OCR text")}</summary>
                  <pre className="mt-2 max-h-28 overflow-auto whitespace-pre-wrap rounded-lg bg-background p-2 text-[10px]">
                    {ocrText.slice(0, 800)}
                  </pre>
                </details>
              )}
            </div>
          )}
          {!method && (
            <p className="rounded-lg border border-gold/30 bg-gold/10 p-3 text-sm font-medium text-gold">
              {t("Select the Telebirr, M-Pesa or CBE logo above first.")}
            </p>
          )}
          {note && (
            <p
              role={note.ok ? "status" : "alert"}
              className={cn(
                "rounded-xl border p-3 text-sm font-bold",
                note.ok
                  ? "border-primary/60 bg-primary/10 text-primary"
                  : "border-destructive/60 bg-destructive/10 text-destructive",
              )}
            >
              {note.ok && <BadgeCheck className="mr-1 inline size-4" />}
              {note.text}
            </p>
          )}
          <p className="text-center text-[11px] text-muted-foreground">
            {t("Deposits")} {DEPOSIT_MIN}–{fmt(DEPOSIT_MAX)} ETB ·{" "}
            {t("Verified receipts credit instantly")}
          </p>
        </section>
      </>
    );
  } else if (tab === "withdraw") {
    body = (
      <section className={`${card} space-y-3 p-4`}>
        {!user ? (
          <p className="text-center text-muted-foreground">{t("Log in to withdraw.")}</p>
        ) : (
          <>
            <label className="block text-sm font-semibold">
              {t("Amount (ETB)")}
              <input
                value={wAmount}
                onChange={(e) => setWAmount(e.target.value.replace(/[^\d.]/g, ""))}
                inputMode="decimal"
                className={`${inputCls} mt-1 w-full`}
                placeholder={`${WITHDRAW_MIN} - ${WITHDRAW_MAX}`}
              />
            </label>
            <label className="block text-sm font-semibold">
              {t("Method")}
              <select
                value={wMethod}
                onChange={(e) => setWMethod(e.target.value as (typeof WITHDRAW_METHODS)[number])}
                className={`${inputCls} mt-1 w-full`}
              >
                {WITHDRAW_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              {t("Account / phone")}
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className={`${inputCls} mt-1 w-full`}
                placeholder="09…"
              />
            </label>
            {note && <p className="text-sm text-destructive">{note.text}</p>}
            <button
              type="button"
              disabled={busy}
              onClick={() => void submitWithdraw()}
              className={`${btnPrimary} w-full`}
            >
              {t("Request withdrawal")}
            </button>
          </>
        )}
      </section>
    );
  } else {
    body = (
      <section className={`${card} divide-y`}>
        {!txs.length && (
          <p className="p-6 text-center text-muted-foreground">{t("No transactions yet.")}</p>
        )}
        {txs.map((x) => (
          <div key={x.id} className="flex items-center gap-3 p-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{t(x.type)}</p>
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
              className={
                x.amount >= 0 ? "tabular-nums text-primary" : "tabular-nums text-destructive"
              }
            >
              {x.amount >= 0 ? "+" : ""}
              {fmt(x.amount)}
            </b>
          </div>
        ))}
      </section>
    );
  }

  return (
    <Page title={t("Wallet")}>
      <section className="relative overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-br from-[#20170a] via-card to-[#101322] p-5 shadow-gold">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold">
              {t("Total balance")}
            </p>
            <p className="mt-1 text-3xl font-black tabular-nums gold-text">
              {fmt(balance)} <span className="text-base">ETB</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("Free Bet")}: {fmt(freeBet)} ETB
            </p>
          </div>
          <div className="gold-coin" aria-hidden="true">
            ETB
          </div>
        </div>
      </section>
      <Seg items={TABS} value={tab} onChange={setTab} label={(v) => TAB_LABEL[v]} />
      {body}
    </Page>
  );
}
