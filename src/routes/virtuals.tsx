import { Link, createFileRoute } from "@tanstack/react-router";
import { Page, btnPrimary, card } from "@/components/app/ui";
import { useT } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/virtuals")({
  head: () =>
    seo(
      "Virtual Football",
      "Virtual football is unavailable; 4-3-3 BET offers real provider-backed football fixtures and results.",
    ),
  component: Virtuals,
});

function Virtuals() {
  const t = useT();
  return (
    <Page title={t("Virtuals")}>
      <section className={`${card} space-y-4 p-6 text-center`}>
        <h2 className="text-lg font-black">No simulated matches are offered</h2>
        <p className="text-sm text-muted-foreground">
          The old device-generated virtual rounds have been removed. Real football betting remains
          available with official provider odds and final scores.
        </p>
        <Link to="/" className={btnPrimary + " w-full"}>
          {t("Football")}
        </Link>
      </section>
    </Page>
  );
}
