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
"Become an official 4-3-3 BET online agent and earn 25% weekly GGR commission on every player you refer."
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
const [method, setMethod] = useState(METHODS);
const [floatPlan, setFloatPlan] = useState(0);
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
You need ${fmt(floatPlan)} ETB in your wallet for initial float. Your balance is ${fmt(s.balance)} ETB.
);
}
const e = s.spend(floatPlan, "Transfer", Online Agent float deposit via ${method});
if (e) return setErr(e);
}
const generatedCode = 433-${name.trim().slice(0, 3).toUpperCase()}${Math.floor(100 + Math.random() * 900)};
setPromoCode(generatedCode);
useApp.setState({ agent: true });
s.notify(
"Online Agent application received",
Your Promo Code is ${generatedCode}. Our team will verify your Telegram within 24 hours.
);
};
return (
);
}
