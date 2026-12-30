import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, btnGold, card, inputCls } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { METHODS, fmt, validPhone } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/agent")({
  head: () =>
    seo(
      "Become an Online Agent",
      "Become an official 4-3-3 BET online agent and earn 25% weekly GGR commission on every player you refer.",
    ),
  component: Agent,
});

function Agent() {
  const t = useT();
  const agent = useApp((s) => s.agent);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [telegram, setTelegram] = useState("");
  const [city, setCity] = useState("");
  const [method, setMethod] = useState<string>(METHODS[0]);
  const [floatPlan, setFloatPlan] = useState<number>(0);
  const [err, setErr] = useState("");
  const [promoCode, setPromoCode] = useState("");

  const submit = () => {
    const s = useApp.getState();
    setErr("");
    if (name.trim().length < 3) return setErr("Enter your full name");
    if (!validPhone(phone)) return setErr("Enter a valid +251 9... or 7... number");
    if (!telegram.trim()) return setErr("Enter your Telegram username (@...)");
    if (!city.trim()) return setErr("Enter your city");

    if (floatPlan > 0) {
      if (s.user && s.balance < floatPlan) {
        return setErr(
          `You need ${fmt(floatPlan)} ETB in your wallet for initial float. Your balance is ${fmt(s.balance)} ETB.`,
        );
      }
      const e = s.spend(floatPlan, "Transfer", `Online Agent float deposit via ${method}`);
      if (e) return setErr(e);
    }

    const generatedCode = `433-${name.trim().slice(0, 3).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;
    setPromoCode(generatedCode);
    useApp.setState({ agent: true });
    s.notify(
      "Online Agent application received",
      `Your Promo Code is ${generatedCode}. Our team will verify your Telegram within 24 hours.`,
    );
  };

  return (
    <Page title={t("Become an Agent")}>
      <section className="rounded-2xl border border-gold bg-card-grad p-5 text-center shadow-gold">
        <p className="text-sm uppercase tracking-widest text-muted-foreground">
          Official 4-3-3 BET Online Agent
        </p>
        <p className="gold-text text-4xl font-black">25% GGR</p>
        <p className="text-sm text-muted-foreground">
          Weekly Net Revenue Share • Free Registration
        </p>
      </section>

      <ul className={`${card} space-y-2 p-4 text-sm`}>
        {[
          "25% weekly GGR commission on all your referred players",
          "Official Online Agent Promo Code & Referral Link",
          "Online Cash-In / Cash-Out float system via Telebirr & Banks",
          "Dedicated Telegram agent support & Monday weekly payouts",
          "Live online agent dashboard to track players & earnings",
        ].map((b) => (
          <li key={b} className="flex gap-2">
            <span className="text-primary">✔</span>
            {b}
          </li>
        ))}
      </ul>

      {agent ? (
        <div role="status" className="space-y-3 rounded-xl border border-primary p-4 text-center">
          <p className="font-bold text-primary">
            ✅ Online Agent application received! Our team will contact you on Telegram within 24
            hours.
          </p>
          {promoCode && (
            <div className="rounded-lg bg-surface p-3">
              <p className="text-xs text-muted-foreground">Your Assigned Promo Code</p>
              <p className="text-xl font-black tracking-wider text-primary">{promoCode}</p>
            </div>
          )}
        </div>
      ) : (
        <section className={`${card} space-y-3 p-4`}>
          <h2 className="font-bold">Online Agent Registration</h2>

          <div>
            <label htmlFor="ag-name" className="mb-1 block text-sm text-muted-foreground">
              Full name
            </label>
            <input
              id="ag-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter full name"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="ag-phone" className="mb-1 block text-sm text-muted-foreground">
              Phone (+251)
            </label>
            <input
              id="ag-phone"
              inputMode="numeric"
              maxLength={9}
              placeholder="9XX XXX XXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="ag-tg" className="mb-1 block text-sm text-muted-foreground">
              Telegram Username
            </label>
            <input
              id="ag-tg"
              placeholder="@username"
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="ag-city" className="mb-1 block text-sm text-muted-foreground">
              City / Sub-city
            </label>
            <input
              id="ag-city"
              placeholder="e.g. Addis Ababa"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-muted-foreground">
              Preferred Payment Method
            </label>
            <div className="grid grid-cols-2 gap-2">
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={method === m}
                  onClick={() => setMethod(m)}
                  className={cn(
                    "tap h-12 rounded-lg border text-sm font-bold last:odd:col-span-2",
                    method === m ? "border-primary bg-primary/15 text-primary" : "bg-surface",
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ag-float" className="mb-1 block text-sm text-muted-foreground">
              Starting Agent Float (Optional)
            </label>
            <select
              id="ag-float"
              value={floatPlan}
              onChange={(e) => setFloatPlan(Number(e.target.value))}
              className={inputCls}
            >
              <option value={0}>0 ETB (25% Promo Code Only - Free)</option>
              <option value={5000}>5,000 ETB (Online Cash-In/Out Float + 25% GGR)</option>
              <option value={10000}>10,000 ETB (Online Cash-In/Out Float + 25% GGR)</option>
            </select>
          </div>

          {err && (
            <p role="alert" className="text-sm text-destructive">
              {err}
            </p>
          )}

          <button type="button" onClick={submit} className={btnGold + " w-full"}>
            {floatPlan > 0
              ? `Pay ${floatPlan.toLocaleString("en-US")} ETB Float & Register`
              : "Register as Online Agent (Free)"}
          </button>
        </section>
      )}
    </Page>
  );
}
