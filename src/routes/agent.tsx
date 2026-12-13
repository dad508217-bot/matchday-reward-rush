import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, btnGold, card, inputCls } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { AGENT_FEE, METHODS, fmt, validPhone } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/agent")({
  head: () => seo("Become an Agent", "Become an official 4-3-3 BET agent for 30,000 ETB and earn commission on every deposit and bet from your customers."),
  component: Agent,
});

function Agent() {
  const t = useT();
  const agent = useApp((s) => s.agent);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [method, setMethod] = useState<string>(METHODS[0]);
  const [err, setErr] = useState("");
  const submit = () => {
    const s = useApp.getState();
    if (name.trim().length < 3) return setErr("Enter your full name");
    if (!validPhone(phone)) return setErr("Enter a valid +251 9... or 7... number");
    if (!city.trim()) return setErr("Enter your city");
    if (s.user && s.balance < AGENT_FEE) return setErr(`You need ${fmt(AGENT_FEE)} ETB in your wallet. Your balance is ${fmt(s.balance)} ETB.`);
    const e = s.spend(AGENT_FEE, "Transfer", `Agent registration via ${method}`);
    if (e) return setErr(e);
    useApp.setState({ agent: true });
    s.notify("Agent registration received", "Our team will call you within 24 hours.");
  };
  return (
    <Page title={t("Become an Agent")}>
      <section className="rounded-2xl border border-gold bg-card-grad p-5 text-center shadow-gold">
        <p className="text-sm uppercase tracking-widest text-muted-foreground">Official 4-3-3 BET Agent</p>
        <p className="gold-text text-4xl font-black">{AGENT_FEE.toLocaleString("en-US")} ETB</p>
        <p className="text-sm text-muted-foreground">One-time registration payment</p>
      </section>
      <ul className={`${card} space-y-2 p-4 text-sm`}>
        {["Up to 30% commission on your customers' net revenue", "5% commission on every customer deposit you process", "Official agent ID, branding kit and shop poster", "Dedicated agent support line and weekly payouts", "Your own agent dashboard to track customers"].map((b) => <li key={b} className="flex gap-2"><span className="text-primary">✔</span>{b}</li>)}
      </ul>
      {agent ? (
        <p role="status" className="rounded-xl border border-primary p-4 text-center font-bold text-primary">✅ Registration received. Our team will call you within 24 hours.</p>
      ) : (
        <section className={`${card} space-y-3 p-4`}>
          <h2 className="font-bold">Registration &amp; payment</h2>
          <div><label htmlFor="ag-name" className="mb-1 block text-sm text-muted-foreground">Full name</label><input id="ag-name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></div>
          <div><label htmlFor="ag-phone" className="mb-1 block text-sm text-muted-foreground">Phone (+251)</label><input id="ag-phone" inputMode="numeric" maxLength={9} placeholder="9XX XXX XXX" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className={inputCls} /></div>
          <div><label htmlFor="ag-city" className="mb-1 block text-sm text-muted-foreground">City / Sub-city</label><input id="ag-city" value={city} onChange={(e) => setCity(e.target.value)} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-2">
            {METHODS.map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={cn("tap h-12 rounded-lg border text-sm font-bold last:odd:col-span-2", method === m ? "border-primary bg-primary/15 text-primary" : "bg-surface")}>{m}</button>)}
          </div>
          {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
          <button type="button" onClick={submit} className={btnGold + " w-full"}>Pay {AGENT_FEE.toLocaleString("en-US")} ETB &amp; register</button>
        </section>
      )}
    </Page>
  );
}
