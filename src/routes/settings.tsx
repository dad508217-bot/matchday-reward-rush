import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, btnPrimary, card, inputCls } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => seo("Settings", "Change language, odds format, your PIN and your daily stake limit on 4-3-3 BET."),
  component: Settings,
});

function Choice<T extends string>({ value, opts, onChange }: { value: T; opts: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {opts.map(([v, label]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn("tap h-12 rounded-lg border text-sm font-bold", value === v ? "border-primary bg-primary/15 text-primary" : "bg-surface")}>{label}</button>)}
    </div>
  );
}

function Settings() {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const oddsFmt = useApp((s) => s.oddsFmt);
  const dailyLimit = useApp((s) => s.dailyLimit);
  const day = useApp((s) => s.day);
  const user = useApp((s) => s.user);
  const [limit, setLimit] = useState("");
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const savePin = () => {
    if (!user) return useApp.getState().setUi({ login: true });
    if (oldPin !== user.pin) return setPinMsg({ ok: false, text: "Current PIN is wrong" });
    if (!/^\d{4}$/.test(newPin)) return setPinMsg({ ok: false, text: "New PIN must be 4 digits" });
    useApp.setState({ user: { ...user, pin: newPin }, lastUser: { ...user, pin: newPin } });
    setOldPin(""); setNewPin("");
    setPinMsg({ ok: true, text: "PIN updated" });
  };
  return (
    <Page title={t("Settings")}>
      <section className={`${card} space-y-2 p-4`}><h2 className="font-bold">{t("Language")}</h2><Choice value={lang} opts={[["en", "English"], ["am", "አማርኛ"]]} onChange={(v) => useApp.setState({ lang: v })} /></section>
      <section className={`${card} space-y-2 p-4`}><h2 className="font-bold">{t("Odds Format")}</h2><Choice value={oddsFmt} opts={[["dec", "Decimal (1.72)"], ["frac", "Fractional (18/25)"]]} onChange={(v) => useApp.setState({ oddsFmt: v })} /></section>
      <section className={`${card} space-y-2 p-4`}>
        <h2 className="font-bold">{t("Daily Stake Limit")}</h2>
        <p className="text-sm text-muted-foreground">Responsible gaming: set the most you can stake per day. Current limit: <b className="text-foreground" data-testid="limit">{dailyLimit ? `${dailyLimit.toLocaleString("en-US")} ETB` : "No limit"}</b> · staked today {day.staked.toLocaleString("en-US")} ETB</p>
        <div className="flex gap-2">
          <input aria-label="Daily limit in ETB" inputMode="numeric" placeholder="e.g. 1000" value={limit} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ""))} className={inputCls} />
          <button type="button" className={btnPrimary + " shrink-0"} onClick={() => { useApp.setState({ dailyLimit: Number(limit) || 0 }); setLimit(""); useApp.getState().toast("info", "Daily limit saved"); }}>{t("Save")}</button>
        </div>
      </section>
      <section className={`${card} space-y-2 p-4`}>
        <h2 className="font-bold">{t("Change PIN")}</h2>
        <input aria-label="Current PIN" type="password" inputMode="numeric" maxLength={4} placeholder="Current PIN" value={oldPin} onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ""))} className={inputCls} />
        <input aria-label="New PIN" type="password" inputMode="numeric" maxLength={4} placeholder="New 4-digit PIN" value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))} className={inputCls} />
        {pinMsg && <p role={pinMsg.ok ? "status" : "alert"} className={pinMsg.ok ? "text-sm text-primary" : "text-sm text-destructive"}>{pinMsg.text}</p>}
        <button type="button" className={btnPrimary + " w-full"} onClick={savePin}>{t("Save")}</button>
      </section>
    </Page>
  );
}
