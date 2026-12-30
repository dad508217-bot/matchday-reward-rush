import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { BackButton, Page, card } from "@/components/app/ui";
import { seo } from "@/lib/seo";

const PAGES: Record<string, { title: string; desc: string; body: [string, string][] }> = {
  terms: {
    title: "Terms & Conditions",
    desc: "The rules for using 4-3-3 BET accounts, bets, bonuses and payments.",
    body: [
      [
        "Eligibility",
        "You must be 18 years or older and resident in Ethiopia to open an account. One account per person and phone number.",
      ],
      [
        "Bets",
        "A bet is accepted once a Ticket ID is issued. Accepted bets cannot be cancelled, but open tickets may be settled early with Cash Out where offered.",
      ],
      [
        "Odds & bonuses",
        "Odds can change until a bet is accepted. Multi-Bet Bonuses, Free Bets and promo codes are credited under the rules shown at the time of the offer. Free Bet stakes are not returned with winnings.",
      ],
      [
        "Payments",
        "Deposits: minimum 100 ETB, maximum 10,000 ETB. Withdrawals: minimum 500 ETB, maximum 250,000 ETB. Use Telebirr, CBE or Bank of Abyssinia. Deposit screenshots and withdrawals are reviewed before completion.",
      ],
      [
        "Fair play",
        "Accounts involved in fraud, multiple accounts or abuse of promotions may be suspended and winnings voided.",
      ],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    desc: "How 4-3-3 BET handles your phone number, account and betting data.",
    body: [
      [
        "What we keep",
        "Your email, phone number, encrypted Supabase credentials, wallet balance, tickets, payment screenshots and transaction history are used only to run your account.",
      ],
      [
        "Sharing",
        "We do not sell your data. Payment details are shared only with the payment method you choose.",
      ],
      [
        "Your choices",
        "You can change your password, set a daily stake limit, or ask support to close your account at any time.",
      ],
    ],
  },
  faq: {
    title: "FAQ",
    desc: "Answers about deposits, withdrawals, bets, cash out, booking codes and games on 4-3-3 BET.",
    body: [
      [
        "How do I deposit?",
        "Open Wallet → Deposit, pick Telebirr, CBE or Bank of Abyssinia, enter 100 to 10,000 ETB and upload your payment screenshot. Your balance is credited after review.",
      ],
      [
        "How long do withdrawals take?",
        "Withdrawals from 500 to 250,000 ETB are sent to your chosen method after confirmation.",
      ],
      [
        "What is a booking code?",
        "A code like #433-892 that saves a bet slip. Share it, or enter one in the Bet Slip to load the same selections.",
      ],
      [
        "What is the Multi-Bet Bonus?",
        "Extra winnings on multi-bets: +10% for 3+, +25% for 5+, +50% for 7+ and +100% for 10+ selections.",
      ],
      ["What is the stake range in games?", "Every game round accepts 10 to 5,000 ETB."],
      [
        "How do I use a promo code?",
        "Open Wallet → Promo Code and enter your code, for example 433WIN, to receive Free Bet credits.",
      ],
    ],
  },
  responsible: {
    title: "Responsible Gaming (18+)",
    desc: "Tools and advice to keep betting fun and under control on 4-3-3 BET.",
    body: [
      ["18+ only", "Betting is strictly for adults. Never let a minor use your account."],
      [
        "Stay in control",
        "Only bet what you can afford to lose. Do not chase losses and take regular breaks.",
      ],
      [
        "Daily stake limit",
        "Set your own maximum daily stake in Settings. Once reached, new bets are blocked until the next day.",
      ],
      [
        "Need help?",
        "If betting stops being fun, contact Live Support and ask for your account to be paused or closed.",
      ],
    ],
  },
  contact: {
    title: "Customer Support",
    desc: "Contact 4-3-3 BET customer support 24/7 by live chat.",
    body: [
      ["Live chat", "Our team answers 24/7 in Amharic and English from the Live Support page."],
      [
        "What to include",
        "Your phone number and, for bet questions, the Ticket ID shown in My Bets.",
      ],
    ],
  },
};

export const Route = createFileRoute("/info/$slug")({
  loader: ({ params }) => {
    const p = PAGES[params.slug];
    if (!p) throw notFound();
    return { title: p.title, desc: p.desc };
  },
  head: ({ loaderData }) =>
    seo(loaderData?.title ?? "Information", loaderData?.desc ?? "4-3-3 BET information."),
  component: Info,
  notFoundComponent: () => (
    <div className="p-6 text-center">
      <p className="mb-4 text-muted-foreground">Page not found.</p>
      <BackButton />
    </div>
  ),
  errorComponent: () => (
    <div className="p-6 text-center">
      <p className="mb-4 text-muted-foreground">This page could not be loaded.</p>
      <BackButton />
    </div>
  ),
});

function Info() {
  const { slug } = Route.useParams();
  const p = PAGES[slug]!;
  return (
    <Page title={p.title}>
      {p.body.map(([h, text]) => (
        <section key={h} className={`${card} p-4`}>
          <h2 className="font-bold">{h}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
        </section>
      ))}
      {(slug === "contact" || slug === "responsible") && (
        <Link
          to="/support"
          className="tap flex h-12 items-center justify-center rounded-lg bg-primary text-sm font-black uppercase text-primary-foreground shadow-neon"
        >
          Open Live Support
        </Link>
      )}
    </Page>
  );
}
