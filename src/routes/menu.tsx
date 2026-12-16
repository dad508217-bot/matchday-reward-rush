import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { TopBar } from "@/components/app/Shell";
import { Bar, TelegramIcon, btnGhost, btnPrimary, card } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { TELEGRAM_CHANNEL, TELEGRAM_GROUP, fmt, userLabel, vipTier } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/menu")({
  head: () => seo("Menu & Profile", "Your 4-3-3 BET profile: wallet, VIP level, rewards, invite friends, agent program, support and settings."),
  component: Menu,
});

const row = "tap flex min-h-13 items-center gap-3 border-b px-4 py-3 text-sm font-medium last:border-b-0";

function Menu() {
  const t = useT();
  const user = useApp((s) => s.user);
  const points = useApp((s) => s.points);
  const balance = useApp((s) => s.balance);
  const freeBet = useApp((s) => s.freeBet);
  const vip = vipTier(points);
  return (
    <div className="pb-36">
      <TopBar />
      <main className="space-y-4 p-4">
        <section className={`${card} p-4`}>
          {user ? (
            <div className="flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-full bg-primary text-xl font-black text-primary-foreground">{userLabel(user.phone).replace(/^\+/, "").slice(0, 1).toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{userLabel(user.phone)}</p>
                <p className="text-xs text-muted-foreground">{fmt(balance)} ETB · {t("Free Bet")} {fmt(freeBet)} ETB</p>
              </div>
              <button type="button" className={btnGhost} onClick={() => useApp.setState({ user: null })}>{t("Log out")}</button>
            </div>
          ) : (
            <button type="button" className={btnPrimary + " w-full"} onClick={() => useApp.getState().setUi({ login: true })}>{t("Login / Register")}</button>
          )}
          <Link to="/rewards" className="mt-4 block">
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-bold text-gold">{t("VIP Level")}: {vip.name}</span>
              <span className="text-muted-foreground">{points.toLocaleString("en-US")} pts{vip.next ? ` · ${vip.next} at ${vip.nextAt.toLocaleString("en-US")}` : ""}</span>
            </div>
            <Bar value={vip.progress} />
          </Link>
        </section>
        {([
          [["💰", "Wallet", "/wallet"], ["🎁", "Rewards", "/rewards"], ["🤝", "Invite Friends", "/refer"], ["🏆", "Super Jackpot", "/jackpot"], ["⚡", "Virtuals", "/virtuals"]],
          [["🧑‍💼", "Become an Agent", "/agent"], ["💬", "Live Support", "/support"], ["📘", "How to Play & Bet", "/guide"], ["⚙️", "Settings", "/settings"]],
        ] as const).map((grp, i) => (
          <nav key={i} className={`${card} overflow-hidden`}>
            {grp.map(([ic, label, to]) => (
              <Link key={to} to={to} className={row}><span className="text-lg">{ic}</span><span className="flex-1">{t(label)}</span><ChevronRight className="size-4 text-muted-foreground" /></Link>
            ))}
          </nav>
        ))}
        <section aria-labelledby="tg-help" className={`${card} space-y-2 p-4`}>
          <h2 id="tg-help" className="flex items-center gap-2 font-bold"><TelegramIcon className="size-5 text-telegram" /> {t("Help & Telegram")}</h2>
          {([[TELEGRAM_GROUP, "Join 4.3.3 betting Telegram Group"], [TELEGRAM_CHANNEL, "Join Official Telegram Channel"]] as const).map(([href, label]) => (
            <a key={href} href={href} target="_blank" rel="noreferrer" className="tap flex min-h-12 items-center gap-3 rounded-lg bg-telegram px-4 py-2 text-sm font-bold text-telegram-foreground">
              <TelegramIcon className="size-6 shrink-0" /><span className="min-w-0 flex-1">{t(label)}</span><ChevronRight className="size-4 shrink-0" />
            </a>
          ))}
        </section>
        <nav className={`${card} overflow-hidden`}>
          {([["terms", "Terms & Conditions"], ["privacy", "Privacy Policy"], ["faq", "FAQ"], ["responsible", "Responsible Gaming"], ["contact", "Customer Support"]] as const).map(([slug, label]) => (
            <Link key={slug} to="/info/$slug" params={{ slug }} className={row}><span className="flex-1">{t(label)}{slug === "responsible" ? " (18+)" : ""}</span><ChevronRight className="size-4 text-muted-foreground" /></Link>
          ))}
        </nav>
        <p className="text-center text-xs text-muted-foreground">18+ · Play responsibly · 4-3-3 BET<br />© 2026 KT PLC · Developed by KT PLC</p>
      </main>
    </div>
  );
}
