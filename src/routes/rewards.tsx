import { createFileRoute } from "@tanstack/react-router";
import { Bar, Page, card } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { vipTier } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/rewards")({
  head: () =>
    seo(
      "VIP Rewards",
      "See your 4-3-3 BET VIP tier without fabricated winners, leaderboards or device-only cash rewards.",
    ),
  component: Rewards,
});

function Rewards() {
  const t = useT();
  const points = useApp((s) => s.points);
  const vip = vipTier(points);
  return (
    <Page title={t("Rewards")}>
      <section className={`${card} space-y-4 p-4`}>
        <div>
          <p className="text-sm text-muted-foreground">{t("VIP Level")}</p>
          <p className="gold-text text-3xl font-black">{vip.name}</p>
          <p className="text-xs text-muted-foreground">{points.toLocaleString("en-US")} points</p>
        </div>
        <Bar value={vip.progress} />
        <ol className="grid grid-cols-4 gap-1 text-center text-xs">
          {vip.tiers.map((x, i) => (
            <li
              key={x.name}
              className={cn(
                "rounded-md border p-2 font-bold",
                i <= vip.index ? "border-gold text-gold" : "text-muted-foreground",
              )}
            >
              {x.name}
              <span className="block font-normal">{x.min.toLocaleString("en-US")}</span>
            </li>
          ))}
        </ol>
      </section>
      <p className={`${card} p-5 text-center text-sm text-muted-foreground`}>
        Device-only cash claims, dummy leaderboards and fabricated winners have been removed.
      </p>
    </Page>
  );
}
