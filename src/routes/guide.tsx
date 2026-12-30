import { Link, createFileRoute } from "@tanstack/react-router";
import { Page, card } from "@/components/app/ui";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/guide")({
  head: () =>
    seo(
      "How to Play & Bet",
      "A beginner guide to deposits, multi-bets, cash out and mini-games on 4-3-3 BET, in English and Amharic.",
    ),
  component: Guide,
});

const STEPS = [
  {
    icon: "💳",
    en: [
      "1. Deposit",
      "Open Wallet, choose Telebirr, CBE or Bank of Abyssinia, enter 100 to 10,000 ETB and upload your payment screenshot. Your balance updates after review.",
    ],
    am: [
      "1. ገንዘብ ማስገባት",
      "ቦርሳን ይክፈቱ፣ ቴሌብር፣ ሲቢኢ ወይም አቢሲኒያ ባንክ ይምረጡ፣ ከ100 እስከ 10,000 ብር ያስገቡ እና የክፍያ ደረሰኝ ፎቶ ይላኩ። ሒሳብዎ ክፍያው ከጸደቀ በኋላ ይዘምናል።",
    ],
    visual: ["Telebirr", "CBE", "Bank of Abyssinia", "Screenshot"],
  },
  {
    icon: "🎯",
    en: [
      "2. Single & Multi-Bets",
      "Tap an odd (1, X or 2) to add it to the bet slip. Add 3 or more matches to earn a Multi-Bet Bonus from +10% up to +100%.",
    ],
    am: [
      "2. ነጠላ እና ብዙ ውርርድ",
      "ኦድስ (1፣ X ወይም 2) ሲነኩ ወደ ውርርድ ካርድ ይገባል። 3 ወይም ከዚያ በላይ ጨዋታ ሲጨምሩ ከ+10% እስከ +100% ቦነስ ያገኛሉ።",
    ],
    visual: ["3+ → +10%", "5+ → +25%", "7+ → +50%", "10+ → +100%"],
  },
  {
    icon: "💰",
    en: [
      "3. Cash Out",
      "In My Bets, open tickets show a green CASH OUT button. Tap it to settle early and get the amount in your wallet right away.",
    ],
    am: [
      "3. ቀድሞ ገንዘብ ማውጣት",
      "በ'ውርርዶቼ' ውስጥ ክፍት ቲኬቶች አረንጓዴ 'ገንዘብ አውጣ' ቁልፍ አላቸው። ሲነኩት ገንዘቡ ወዲያውኑ ወደ ቦርሳዎ ይገባል።",
    ],
    visual: ["Open ⏳", "CASH OUT", "Wallet ✅"],
  },
  {
    icon: "☕",
    en: [
      "4. Mini-Games",
      "In Jebena Pour, Aviator, Soda Rocket and Bajaj Rush, place a stake (10 to 5,000 ETB) before the countdown ends, then CASH OUT before it crashes, or set an Auto Cash Out target.",
    ],
    am: [
      "4. ሚኒ ጨዋታዎች",
      "በጀበና፣ አቪዬተር፣ ሶዳ ሮኬት እና ባጃጅ ራሽ ቆጠራው ሳያልቅ (ከ10 እስከ 5,000 ብር) ይወራረዱ፤ ከመውደቁ በፊት 'ገንዘብ አውጣ' ይንኩ ወይም ራስ-ሰር ማውጫ ያስቀምጡ።",
    ],
    visual: ["BET", "1.00x → 2.35x", "CASH OUT"],
  },
] as const;

function Guide() {
  const lang = useApp((s) => s.lang);
  return (
    <Page title={lang === "am" ? "እንዴት መጫወት እንደሚቻል" : "How to Play & Bet"}>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Guide language">
        {(["en", "am"] as const).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={lang === l}
            onClick={() => useApp.setState({ lang: l })}
            className={cn(
              "tap h-11 rounded-lg border text-sm font-bold",
              lang === l ? "border-primary bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            {l === "en" ? "English" : "አማርኛ"}
          </button>
        ))}
      </div>
      {STEPS.map((s) => (
        <section key={s.en[0]} className={`${card} p-4`}>
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/15 text-2xl">
              {s.icon}
            </span>
            <h2 className="text-lg font-black">{s[lang][0]}</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s[lang][1]}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {s.visual.map((v, i) => (
              <span key={v} className="flex items-center gap-1.5 text-xs font-bold">
                {i > 0 && <span className="text-muted-foreground">→</span>}
                <span
                  className={cn(
                    "rounded-md border px-2 py-1.5",
                    v === "CASH OUT" ? "bg-gold-grad text-gold-foreground" : "bg-surface",
                  )}
                >
                  {v}
                </span>
              </span>
            ))}
          </div>
        </section>
      ))}
      <Link
        to="/"
        className="tap flex h-12 items-center justify-center rounded-lg bg-primary text-sm font-black uppercase text-primary-foreground shadow-neon"
      >
        {lang === "am" ? "አሁን ጀምር" : "Start betting"}
      </Link>
    </Page>
  );
}
