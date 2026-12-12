import { createFileRoute } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Page, btnGold, btnPrimary, card } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { REFERRAL_BONUS } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/refer")({
  head: () => seo("Refer & Earn 500 ETB", "Invite friends to 4-3-3 BET with your link and claim a 500 ETB bonus for every friend who deposits."),
  component: Refer,
});

const FRIENDS = [
  { id: "f1", phone: "+251 91•••204", status: "Deposited" }, { id: "f2", phone: "+251 93•••871", status: "Deposited" }, { id: "f3", phone: "+251 70•••566", status: "Joined" },
] as const;

function Refer() {
  const t = useT();
  const user = useApp((s) => s.user);
  const refCode = useApp((s) => s.refCode);
  const claimed = useApp((s) => s.refClaimed);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const link = `${origin}/?ref=${refCode || "433BET"}`;
  const copy = () => { void navigator.clipboard?.writeText(link); useApp.getState().toast("info", "Referral link copied", link); };
  const claim = (id: string) => {
    const s = useApp.getState();
    if (!s.user) return s.setUi({ login: true });
    useApp.setState({ refClaimed: [...s.refClaimed, id] });
    s.credit(REFERRAL_BONUS, "Bonus", "Refer & Earn");
    s.toast("win", "Referral bonus claimed", `+${REFERRAL_BONUS} ETB`);
  };
  return (
    <Page title={t("Invite Friends")}>
      <section className={`${card} space-y-3 p-4 text-center`}>
        <p className="text-4xl">🤝</p>
        <h2 className="text-xl font-black">Refer &amp; Earn <span className="gold-text">{REFERRAL_BONUS} ETB</span></h2>
        <p className="text-sm text-muted-foreground">Share your link. When a friend registers and makes a first deposit, you get {REFERRAL_BONUS} ETB.</p>
        <p className="truncate rounded-lg border border-dashed bg-surface p-3 text-sm font-bold text-primary" data-testid="ref-link">{link}</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={copy} className={btnPrimary}><Copy className="size-4" /> {t("Copy Link")}</button>
          <a className={btnGold} target="_blank" rel="noreferrer" href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("Join me on 4-3-3 BET!")}`}>Telegram</a>
        </div>
        {!user && <p className="text-xs text-muted-foreground">Log in to get your personal link.</p>}
      </section>
      <h2 className="text-sm font-bold uppercase text-muted-foreground">Invited friends ({FRIENDS.length})</h2>
      <section className={`${card} divide-y`}>
        {FRIENDS.map((f) => {
          const got = claimed.includes(f.id);
          return (
            <div key={f.id} className="flex items-center gap-3 p-3 text-sm">
              <span className="min-w-0 flex-1 font-medium">{f.phone}<span className="block text-xs text-muted-foreground">{f.status === "Deposited" ? "Registered · first deposit made" : "Registered · waiting for deposit"}</span></span>
              {f.status === "Deposited" ? (
                <button type="button" disabled={got} onClick={() => claim(f.id)} className={btnGold + " h-11"}>{got ? t("Claimed") : `${t("Claim")} ${REFERRAL_BONUS} ETB`}</button>
              ) : <span className="text-xs text-muted-foreground">Pending</span>}
            </div>
          );
        })}
      </section>
    </Page>
  );
}
