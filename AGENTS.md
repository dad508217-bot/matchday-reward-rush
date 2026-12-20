<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Supabase owns auth sessions, profiles, wallet balances, online tickets and transactions; `src/lib/online.ts` synchronizes them into the zustand store, while only settings/favourites persist on the device. Wallet writes go through the atomic SQL functions in `supabase-setup.sql`; provider results are written only by the service-key server helpers in `src/lib/football.server.ts`, never by a browser. Why: client-side settlement or score submission could credit real balances fraudulently.
- Money and betting rules (limits, odds boost, bonus tiers, promo codes) are pure functions/constants in `src/lib/rules.ts`, covered by `src/test/rules.test.ts`. Why: one place to change a rule and test it.
- Real fixtures, odds and scores come from The Odds API through `src/lib/odds.functions.ts` and are stored in Supabase `football_matches`; `src/lib/data.ts` holds only reference types and the pure `judge` rule. `src/lib/engine.ts` triggers server settlement and never simulates a match. No `Math.random()` or `Date` at module scope or in render. Why: real-money bets require provider data and Workers/hydration safety.
- Shared UI is in `src/components/app/ui.tsx`; inner pages use `<Page title>` (Back button + balance), tab pages use `<TopBar />`. Full-screen games use `GameShell`. Why: every inner screen must have the Back button.
- Game animation frames write a `--p` CSS variable and text via refs, moving elements only with transforms. Why: 60fps on phones.
- UI text goes through `useT()`; add Amharic strings to the dictionary in `src/lib/i18n.ts`. Team names, "to win" labels and kick-off times go through `useL()`.
- Sign-in uses Supabase email/password; the worldwide phone number is profile metadata only until phone auth is enabled in the owner's Supabase project. Never persist passwords in zustand. Why: Supabase Auth owns credentials and email confirmation is enabled.
- The home route's share image is the CDN asset `src/assets/og-share.jpg.asset.json`, made absolute with `getRequestOrigin` (`src/lib/origin.functions.ts`) in its loader. Why: link previews need a full https URL and hosts must not be hardcoded.
- Club badges are fixed image URLs by team id in `src/lib/badges.ts`; `Crest` falls back to the drawn crest when a team has none or the image fails. Never look badges up from an API at runtime. Why: the free lookup is rate-limited and returns wrong clubs for loose names.

- Football reads, settlement and event details share a persisted two-hour Supabase refresh claim; never add direct provider fetches or process-local caches. Why: one visitor must not multiply the owner’s provider usage.
