# Roadmap
- [x] Build 4-3-3 BET from the uploaded design with features 1-50
- [x] Dec 2026 mobile upgrade and verification
- [x] Build Supabase email auth, profile creation/synchronisation and realtime wallet balance
- [x] Place sports tickets through atomic database operations; load My Bets from Supabase
- [x] Add Telebirr / CBE / Bank of Abyssinia deposit requests with screenshot upload, withdrawals and transaction history
- [x] Fetch and browser-verify real football fixtures, 1X2 / totals / both-teams-to-score odds and scores from The Odds API
- [ ] Remove simulated football fixtures, generated results, dummy winners/history and client-only sports settlement
- [ ] Store provider odds/results securely in Supabase; validate every selection and stake in the database
- [ ] Settle finished sports and real-fixture jackpot tickets automatically and credit winning wallets exactly once
- [ ] Add rule tests and verify real-data, balance and settlement behaviour in the browser
- [ ] Waits on the owner: run the updated `supabase-setup.sql` in Supabase → SQL Editor, then verify sign-up, bet debit and automatic payout with a real account
- [ ] Waits on the provider: keep an active The Odds API key with available usage quota for real fixtures and automatic settlement
- [x] Hide the published "Edit with Lovable" badge through the supported publishing setting

- [x] Persist a shared two-hour football refresh claim and snapshot; remove separate settlement/detail provider calls
- [x] Test shared cache reuse, failed refreshes and concurrent refresh claims (23 tests passed; actual SQL verified in isolated PostgreSQL; browser verified safe unavailable-data state)
- [ ] Waits on the owner: run the updated `supabase-setup.sql` in the external Supabase SQL Editor; server service access is configured, but live `football_refresh_cache` is absent. Live cache reuse/debit/payout verification waits on this setup.
