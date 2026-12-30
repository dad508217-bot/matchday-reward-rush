import { createFileRoute } from "@tanstack/react-router";
import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BackBar } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/support")({
  head: () =>
    seo(
      "24/7 Live Support",
      "Chat with 4-3-3 BET support in Amharic or English about deposits, withdrawals, bets and bonuses.",
    ),
  component: Support,
});

const RULES: [RegExp, string, string][] = [
  [
    /deposit|ማስገባት|አስገባ|ገቢ/i,
    "Deposits are instant with Telebirr, CBE Birr, Chapa, Amole or M-Pesa. Minimum 100 ETB, maximum 10,000 ETB per deposit. Open Wallet → Deposit.",
    "ገንዘብ በቴሌብር፣ ሲቢኢ ብር፣ ቻፓ፣ አሞሌ ወይም ኤም-ፔሳ ወዲያውኑ ይገባል። ዝቅተኛው 100 ብር፣ ከፍተኛው 10,000 ብር ነው። ቦርሳ → ገንዘብ አስገባ ይክፈቱ።",
  ],
  [
    /withdraw|ማውጣት|አውጣ|ወጪ/i,
    "Withdrawals are from 500 ETB up to 250,000 ETB. Open Wallet → Withdraw and choose your method.",
    "ገንዘብ ማውጣት ከ500 ብር እስከ 250,000 ብር ነው። ቦርሳ → ገንዘብ አውጣ ይክፈቱ።",
  ],
  [
    /bonus|promo|code|ቦነስ|ኮድ/i,
    "Enter a promo code such as 433WIN in Wallet → Promo Code to get Free Bet credits. Multi-bets also earn +10% to +100% bonus.",
    "እንደ 433WIN ያለ የፕሮሞ ኮድ በቦርሳ → የፕሮሞ ኮድ ያስገቡ እና ነፃ ውርርድ ያግኙ።",
  ],
  [
    /cash ?out|ticket|ቲኬት/i,
    "Open My Bets to see your tickets. Open tickets show a green CASH OUT button, and you can check any ticket by its ID.",
    "ቲኬቶችዎን በ'ውርርዶቼ' ያገኛሉ። ክፍት ቲኬት ላይ አረንጓዴ 'ገንዘብ አውጣ' ቁልፍ አለ።",
  ],
  [
    /agent|ወኪል/i,
    "You can become an official agent for 30,000 ETB. Open Menu → Become an Agent.",
    "በ30,000 ብር ኦፊሴላዊ ወኪል መሆን ይችላሉ። ምናሌ → ወኪል ይሁኑ።",
  ],
  [
    /pin|password|login|ፒን|መግባት/i,
    "Log in with your +251 number and 4-digit PIN. You can change your PIN in Menu → Settings.",
    "በ+251 ቁጥርዎ እና ባለ 4 አሃዝ ፒን ይግቡ። ፒን በምናሌ → ቅንብሮች መቀየር ይችላሉ።",
  ],
];
const isAm = (s: string) => /[\u1200-\u137F]/.test(s);

function Support() {
  const t = useT();
  const [msgs, setMsgs] = useState([
    {
      me: false,
      text: "ሰላም! Welcome to 4-3-3 BET support. How can we help you today? በአማርኛ ወይም በእንግሊዝኛ መጻፍ ይችላሉ።",
    },
  ]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs]);
  const send = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setText("");
    setMsgs((m) => [...m, { me: true, text: q }]);
    const am = isAm(q);
    const hit = RULES.find(([re]) => re.test(q));
    const reply = hit
      ? am
        ? hit[2]
        : hit[1]
      : am
        ? "እናመሰግናለን። ወኪላችን በቅርቡ ይመልስልዎታል። ስለ ገንዘብ ማስገባት፣ ማውጣት፣ ቦነስ ወይም ቲኬት መጠየቅ ይችላሉ።"
        : "Thank you. An agent will follow up shortly. You can ask about deposits, withdrawals, bonuses, tickets or becoming an agent.";
    setTimeout(() => setMsgs((m) => [...m, { me: false, text: reply }]), 700);
  };
  return (
    <div className="flex h-dvh flex-col pb-16">
      <BackBar title={t("Live Support")} />
      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {msgs.map((m, i) => (
          <p
            key={i}
            className={cn(
              "anim-pop w-fit max-w-[85%] rounded-2xl px-3.5 py-2 text-sm",
              m.me ? "ml-auto bg-primary text-primary-foreground" : "border bg-card",
            )}
          >
            {m.text}
          </p>
        ))}
        <div ref={end} />
      </div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-3 pb-2">
        {["How do I deposit?", "Withdraw limits", "Promo code", "ገንዘብ ማውጣት"].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => send(q)}
            className="tap h-10 shrink-0 rounded-full border bg-card px-3 text-xs font-semibold"
          >
            {q}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2 border-t bg-background p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <input
          aria-label="Message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message… / መልእክት ይጻፉ…"
          className="h-12 min-w-0 flex-1 rounded-lg border bg-surface px-3 outline-hidden focus:border-primary"
        />
        <button
          type="submit"
          aria-label="Send"
          className="tap grid size-12 place-items-center rounded-lg bg-primary text-primary-foreground"
        >
          <Send className="size-5" />
        </button>
      </form>
    </div>
  );
}
