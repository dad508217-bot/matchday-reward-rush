import { createFileRoute } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Page, btnGold, btnPrimary, card } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { REFERRAL_BONUS } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/refer")({
  head: () =>
    seo(
      "Invite Friends",
      "Share your personal 4-3-3 BET invitation link without fabricated friends or device-only bonus claims.",
    ),
  component: Refer,
});

function Refer() {
  const t = useT();
  const user = useApp((s) => s.user);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const code = user ? `433-${user.id.slice(0, 8).toUpperCase()}` : "";
  const link = code ? `${origin}/?ref=${code}` : "";
  const copy = () => {
    if (!link) return useApp.getState().setUi({ login: true });
    void navigator.clipboard?.writeText(link);
    useApp.getState().toast("info", "Referral link copied", link);
  };
  return (
    <Page title={t("Invite Friends")}>
      <section className={`${card} space-y-3 p-4 text-center`}>
        <p className="text-4xl">🤝</p>
        <h2 className="text-xl font-black">
          Refer &amp; Earn <span className="gold-text">{REFERRAL_BONUS} ETB</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Sign in to create your personal invitation link. No invented friend list or unverified
          bonus claims are shown.
        </p>
        <p
          className="truncate rounded-lg border border-dashed bg-surface p-3 text-sm font-bold text-primary"
          data-testid="ref-link"
        >
          {link || "Sign in to get your personal link"}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={copy} className={btnPrimary}>
            <Copy className="size-4" /> {t("Copy Link")}
          </button>
          {link ? (
            <a
              className={btnGold}
              target="_blank"
              rel="noreferrer"
              href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("Join me on 4-3-3 BET!")}`}
            >
              Telegram
            </a>
          ) : (
            <button
              type="button"
              className={btnGold}
              onClick={() => useApp.getState().setUi({ login: true })}
            >
              {t("Sign in")}
            </button>
          )}
        </div>
      </section>
    </Page>
  );
}
