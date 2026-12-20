-- 4-3-3 BET / KT PLC: run once in Supabase → SQL Editor as the project owner.
-- This script keeps account rows private, creates missing columns, and makes
-- wallet debits + ticket + transaction writes atomic. The service key is used
-- only by server code; browsers receive only their own account rows.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  phone text,
  balance numeric not null default 0,
  free_bet numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists balance numeric not null default 0;
alter table public.profiles add column if not exists free_bet numeric not null default 0;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

create table if not exists public.bets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ticket_number text unique,
  kind text not null default 'sport',
  stake numeric not null,
  odds numeric not null,
  bonus_pct numeric not null default 0,
  potential numeric not null,
  payout numeric not null default 0,
  status text not null default 'open',
  selections jsonb not null default '[]'::jsonb,
  free boolean not null default false,
  created_at timestamptz not null default now(),
  settled_at timestamptz
);
alter table public.bets add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.bets add column if not exists ticket_number text;
alter table public.bets add column if not exists kind text not null default 'sport';
alter table public.bets add column if not exists stake numeric;
alter table public.bets add column if not exists odds numeric;
alter table public.bets add column if not exists bonus_pct numeric not null default 0;
alter table public.bets add column if not exists potential numeric;
alter table public.bets add column if not exists payout numeric not null default 0;
alter table public.bets add column if not exists status text not null default 'open';
alter table public.bets add column if not exists selections jsonb not null default '[]'::jsonb;
alter table public.bets add column if not exists free boolean not null default false;
alter table public.bets add column if not exists created_at timestamptz not null default now();
alter table public.bets add column if not exists settled_at timestamptz;
create unique index if not exists bets_ticket_number_key on public.bets(ticket_number);
create index if not exists bets_user_created_idx on public.bets(user_id, created_at desc);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bet_id uuid references public.bets(id) on delete set null,
  type text not null,
  amount numeric not null,
  status text not null default 'completed',
  method text,
  note text,
  proof_path text,
  destination text,
  created_at timestamptz not null default now()
);
alter table public.transactions add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.transactions add column if not exists bet_id uuid references public.bets(id) on delete set null;
alter table public.transactions add column if not exists type text;
alter table public.transactions add column if not exists amount numeric;
alter table public.transactions add column if not exists status text not null default 'completed';
alter table public.transactions add column if not exists method text;
alter table public.transactions add column if not exists note text;
alter table public.transactions add column if not exists proof_path text;
alter table public.transactions add column if not exists destination text;
alter table public.transactions add column if not exists created_at timestamptz not null default now();
create index if not exists transactions_user_created_idx on public.transactions(user_id, created_at desc);

-- Only the app's server may write these provider-supplied fixtures, odds and
-- scores. The security-definer bet functions read them to price and settle bets.
create table if not exists public.football_matches (
  id text primary key,
  sport_key text not null,
  home_team text not null,
  away_team text not null,
  commence_time timestamptz not null,
  home_score integer,
  away_score integer,
  completed boolean not null default false,
  odds jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.football_matches add column if not exists sport_key text;
alter table public.football_matches add column if not exists home_team text;
alter table public.football_matches add column if not exists away_team text;
alter table public.football_matches add column if not exists commence_time timestamptz;
alter table public.football_matches add column if not exists home_score integer;
alter table public.football_matches add column if not exists away_score integer;
alter table public.football_matches add column if not exists completed boolean not null default false;
alter table public.football_matches add column if not exists odds jsonb not null default '{}'::jsonb;
alter table public.football_matches add column if not exists updated_at timestamptz not null default now();
create index if not exists football_matches_completed_idx on public.football_matches(completed, commence_time);

alter table public.profiles enable row level security;
alter table public.bets enable row level security;
alter table public.transactions enable row level security;
alter table public.football_matches enable row level security;
revoke all on public.profiles, public.bets, public.transactions, public.football_matches from anon;
revoke all on public.profiles, public.bets, public.transactions, public.football_matches from authenticated;
grant all on public.profiles, public.bets, public.transactions, public.football_matches to service_role;
grant select on public.profiles, public.bets, public.transactions to authenticated;
grant insert (id, email, phone) on public.profiles to authenticated;
grant update (phone) on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "bets_select_own" on public.bets;
create policy "bets_select_own" on public.bets for select to authenticated using (user_id = auth.uid());
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions for select to authenticated using (user_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, phone)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'phone', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.place_bet(
  p_stake numeric,
  p_kind text,
  p_selections jsonb,
  p_free boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_balance numeric;
  v_free numeric;
  v_id uuid := gen_random_uuid();
  v_ticket text;
  v_odds numeric := 1;
  v_odd numeric;
  v_pct numeric := 0;
  v_base numeric;
  v_potential numeric;
  v_count integer;
  v_sel jsonb;
  v_total jsonb;
  v_verified jsonb := '[]'::jsonb;
  v_match public.football_matches%rowtype;
  v_market text;
  v_pick text;
  v_match_ids text[] := '{}';
begin
  if v_uid is null then raise exception 'Please log in to place a bet'; end if;
  if p_kind not in ('sport', 'jackpot') then raise exception 'This betting product is not available'; end if;
  if jsonb_typeof(p_selections) <> 'array' then raise exception 'Invalid selections'; end if;
  select jsonb_array_length(p_selections) into v_count;
  if v_count < 1 or v_count > 30 then raise exception 'Invalid number of selections'; end if;
  if p_kind = 'jackpot' and (v_count <> 11 or p_stake <> 100) then raise exception 'Jackpot requires 11 picks and exactly 100 ETB'; end if;
  if p_kind <> 'jackpot' and (p_stake < 10 or p_stake > 1000000) then raise exception 'Invalid stake'; end if;

  -- Re-price every leg from server-synchronised provider odds. A browser can
  -- neither invent a fixture nor change the odd used to calculate its payout.
  for v_sel in select value from jsonb_array_elements(p_selections) loop
    select * into v_match from public.football_matches where id = v_sel ->> 'matchId';
    if not found then raise exception 'This real match is no longer available'; end if;
    if v_match.completed then raise exception 'Betting is closed for this finished match'; end if;
    if v_match.id = any(v_match_ids) then raise exception 'Only one selection per match is allowed'; end if;
    v_match_ids := array_append(v_match_ids, v_match.id);
    v_market := v_sel ->> 'market';
    v_pick := v_sel ->> 'pick';
    v_odd := null;

    if v_market = '1x2' and v_pick in ('1', 'X', '2') then
      v_odd := case v_pick
        when '1' then nullif(v_match.odds -> 'h2h' ->> 0, '')::numeric
        when 'X' then nullif(v_match.odds -> 'h2h' ->> 1, '')::numeric
        else nullif(v_match.odds -> 'h2h' ->> 2, '')::numeric end;
    elsif v_market = 'btts' and v_pick in ('GG', 'NG') then
      v_odd := nullif(v_match.odds -> 'btts' ->> case when v_pick = 'GG' then 'yes' else 'no' end, '')::numeric;
    elsif v_market = 'ou' and v_pick ~ '^[OU][0-9]+(\.[0-9]+)?$' then
      for v_total in select value from jsonb_array_elements(coalesce(v_match.odds -> 'totals', '[]'::jsonb)) loop
        if (v_total ->> 'line')::numeric = substr(v_pick, 2)::numeric then
          v_odd := nullif(v_total ->> case when v_pick like 'O%' then 'over' else 'under' end, '')::numeric;
        end if;
      end loop;
    else
      raise exception 'This market is not supported for real-money betting';
    end if;

    if v_odd is null then raise exception 'This odd is no longer available'; end if;
    v_odd := round(v_odd + 0.02, 2);
    if v_odd < 1.01 or v_odd > 1000 then raise exception 'Invalid provider odd'; end if;
    if nullif(v_sel ->> 'odd', '')::numeric is distinct from v_odd then
      raise exception 'Odds have changed. Remove the selection and add it again.';
    end if;

    v_sel := jsonb_set(v_sel - 'res' - 'legs', '{title}', to_jsonb(v_match.home_team || ' vs ' || v_match.away_team), true);
    v_sel := jsonb_set(v_sel, '{odd}', to_jsonb(v_odd), true);
    v_verified := v_verified || jsonb_build_array(v_sel);
    v_odds := v_odds * v_odd;
  end loop;

  v_odds := round(v_odds, 2);
  if p_kind = 'jackpot' then
    v_potential := 500000;
  else
    v_pct := case when v_count >= 10 then 100 when v_count >= 7 then 50 when v_count >= 5 then 25 when v_count >= 3 then 10 else 0 end;
    v_base := round(p_stake * v_odds, 2);
    v_potential := round(v_base + greatest(0, v_base - p_stake) * v_pct / 100, 2);
    if p_free then v_potential := round(v_potential - p_stake, 2); end if;
  end if;

  -- The row lock and balance predicate make concurrent overspending impossible.
  select balance, free_bet into v_balance, v_free from public.profiles where id = v_uid for update;
  if not found then raise exception 'Profile not found'; end if;
  if p_free then
    if v_free < p_stake then raise exception 'Insufficient Free Bet balance'; end if;
    update public.profiles set free_bet = free_bet - p_stake, updated_at = now()
    where id = v_uid and free_bet >= p_stake;
  else
    if v_balance < p_stake then raise exception 'Insufficient balance. Please deposit.'; end if;
    update public.profiles set balance = balance - p_stake, updated_at = now()
    where id = v_uid and balance >= p_stake;
  end if;

  v_ticket := '433-' || lpad((floor(random() * 900000 + 100000))::integer::text, 6, '0');
  insert into public.bets (id, user_id, ticket_number, kind, stake, odds, bonus_pct, potential, selections, free)
  values (v_id, v_uid, v_ticket, p_kind, p_stake, v_odds, v_pct, v_potential, v_verified, p_free);
  insert into public.transactions (user_id, bet_id, type, amount, status, note)
  values (v_uid, v_id, 'bet_placed', case when p_free then 0 else -p_stake end, 'completed', 'Ticket ' || v_ticket);
  return v_id;
end;
$$;

create or replace function public.request_deposit(p_amount numeric, p_method text, p_proof_path text, p_phone text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_id uuid := gen_random_uuid();
begin
  if v_uid is null then raise exception 'Please log in first'; end if;
  if p_amount < 100 or p_amount > 10000 then raise exception 'Deposit must be between 100 and 10,000 ETB'; end if;
  if p_method not in ('Telebirr', 'CBE', 'Bank of Abyssinia') then raise exception 'Unsupported deposit method'; end if;
  if p_proof_path not like v_uid::text || '/%' then raise exception 'A payment screenshot is required'; end if;
  insert into public.transactions (id, user_id, type, amount, status, method, note, proof_path)
  values (v_id, v_uid, 'deposit', p_amount, 'pending', p_method, 'Deposit proof received; awaiting review', p_proof_path);
  return v_id;
end;
$$;

create or replace function public.request_withdrawal(p_amount numeric, p_method text, p_destination text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_uid uuid := auth.uid(); v_id uuid := gen_random_uuid(); v_balance numeric;
begin
  if v_uid is null then raise exception 'Please log in first'; end if;
  if p_amount < 500 or p_amount > 250000 then raise exception 'Withdrawal must be between 500 and 250,000 ETB'; end if;
  if p_method not in ('Telebirr', 'CBE', 'Bank of Abyssinia') then raise exception 'Unsupported withdrawal method'; end if;
  if length(trim(p_destination)) < 9 then raise exception 'Enter the receiving phone or account number'; end if;
  select balance into v_balance from public.profiles where id = v_uid for update;
  if not found or v_balance < p_amount then raise exception 'Insufficient balance'; end if;
  update public.profiles set balance = balance - p_amount, updated_at = now() where id = v_uid;
  insert into public.transactions (id, user_id, type, amount, status, method, note, destination)
  values (v_id, v_uid, 'withdrawal', -p_amount, 'pending', p_method, 'Withdrawal awaiting review', trim(p_destination));
  return v_id;
end;
$$;

create or replace function public.cash_out_bet(p_bet_id uuid)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_bet public.bets%rowtype;
  v_won numeric := 1;
  v_value numeric;
  v_sel jsonb;
begin
  if v_uid is null then raise exception 'Please log in first'; end if;
  select * into v_bet from public.bets where id = p_bet_id and user_id = v_uid for update;
  if not found or v_bet.status <> 'open' or v_bet.kind <> 'sport' or v_bet.free then raise exception 'Cash Out is not available for this ticket'; end if;
  for v_sel in select value from jsonb_array_elements(v_bet.selections) loop
    if v_sel ->> 'res' = 'won' then v_won := v_won * (v_sel ->> 'odd')::numeric; end if;
  end loop;
  v_value := round(least(v_bet.potential * 0.95, v_bet.stake * v_won * 0.9), 2);
  if v_value <= 0 then raise exception 'Cash Out is not available'; end if;
  update public.bets set status = 'cashed', payout = v_value, settled_at = now() where id = v_bet.id;
  update public.profiles set balance = balance + v_value, updated_at = now() where id = v_uid;
  insert into public.transactions (user_id, bet_id, type, amount, status, note)
  values (v_uid, v_bet.id, 'cash_out', v_value, 'completed', 'Cash Out ' || v_bet.ticket_number);
  return v_value;
end;
$$;

-- Pure final-score decision shared by all supported real provider markets.
create or replace function public.selection_won(p_selection jsonb, p_home integer, p_away integer)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  v_market text := p_selection ->> 'market';
  v_pick text := p_selection ->> 'pick';
  v_line numeric;
  v_leg jsonb;
begin
  if p_selection ? 'legs' then
    for v_leg in select value from jsonb_array_elements(p_selection -> 'legs') loop
      if not public.selection_won(v_leg, p_home, p_away) then return false; end if;
    end loop;
    return true;
  end if;
  if v_market = '1x2' then
    return case v_pick when '1' then p_home > p_away when 'X' then p_home = p_away when '2' then p_home < p_away else false end;
  elsif v_market = 'btts' then
    return case v_pick when 'GG' then p_home > 0 and p_away > 0 when 'NG' then not (p_home > 0 and p_away > 0) else false end;
  elsif v_market = 'ou' and v_pick ~ '^[OU][0-9]+(\.[0-9]+)?$' then
    v_line := substr(v_pick, 2)::numeric;
    return case when v_pick like 'O%' then p_home + p_away > v_line else p_home + p_away < v_line end;
  end if;
  return false;
end;
$$;

-- Settles a bounded batch under ticket row locks. Terminal tickets leave the
-- open set, so retries and overlapping provider refreshes cannot pay twice.
create or replace function public.settle_finished_bets()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bet public.bets%rowtype;
  v_match public.football_matches%rowtype;
  v_sel jsonb;
  v_sels jsonb := '[]'::jsonb;
  v_changed boolean;
  v_pending boolean;
  v_lost boolean;
  v_won boolean;
  v_status text;
  v_settled integer := 0;
begin
  for v_bet in
    select b.* from public.bets b
    where b.status = 'open' and b.kind in ('sport', 'jackpot')
      and exists (
        select 1 from jsonb_array_elements(b.selections) s(value)
        join public.football_matches f on f.id = s.value ->> 'matchId'
        where f.completed and f.home_score is not null and f.away_score is not null
      )
    order by b.id
    limit 500
    for update of b
  loop
    v_sels := '[]'::jsonb;
    v_changed := false;
    v_pending := false;
    v_lost := false;
    for v_sel in select value from jsonb_array_elements(v_bet.selections) loop
      select * into v_match from public.football_matches
      where id = v_sel ->> 'matchId' and completed and home_score is not null and away_score is not null;
      if found then
        v_won := public.selection_won(v_sel, v_match.home_score, v_match.away_score);
        v_sel := jsonb_set(v_sel - 'res', '{res}', to_jsonb(case when v_won then 'won' else 'lost' end), true);
        v_changed := true;
      end if;
      if v_sel ->> 'res' = 'lost' then v_lost := true; end if;
      if v_sel ->> 'res' is null then v_pending := true; end if;
      v_sels := v_sels || jsonb_build_array(v_sel);
    end loop;
    if not v_changed then continue; end if;

    if v_lost then
      v_status := 'lost';
    elsif not v_pending then
      v_status := 'won';
    else
      v_status := 'open';
    end if;

    update public.bets set
      selections = v_sels,
      status = v_status,
      payout = case when v_status = 'won' then v_bet.potential else 0 end,
      settled_at = case when v_status = 'open' then null else now() end
    where id = v_bet.id and status = 'open';

    if v_status = 'won' then
      update public.profiles set balance = balance + v_bet.potential, updated_at = now() where id = v_bet.user_id;
      insert into public.transactions (user_id, bet_id, type, amount, status, note)
      values (v_bet.user_id, v_bet.id, 'bet_win', v_bet.potential, 'completed', 'Winning ticket ' || v_bet.ticket_number);
    end if;
    if v_status <> 'open' then v_settled := v_settled + 1; end if;
  end loop;
  return v_settled;
end;
$$;

create or replace function public.sync_football_matches(p_matches jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
begin
  if jsonb_typeof(p_matches) <> 'array' then raise exception 'Invalid provider matches'; end if;
  insert into public.football_matches
    (id, sport_key, home_team, away_team, commence_time, home_score, away_score, completed, odds, updated_at)
  select id, sport_key, home_team, away_team, commence_time, home_score, away_score, completed, odds, now()
  from jsonb_to_recordset(p_matches) as x(
    id text, sport_key text, home_team text, away_team text, commence_time timestamptz,
    home_score integer, away_score integer, completed boolean, odds jsonb
  )
  on conflict (id) do update set
    sport_key = excluded.sport_key,
    home_team = excluded.home_team,
    away_team = excluded.away_team,
    commence_time = excluded.commence_time,
    home_score = coalesce(excluded.home_score, public.football_matches.home_score),
    away_score = coalesce(excluded.away_score, public.football_matches.away_score),
    completed = public.football_matches.completed or excluded.completed,
    odds = excluded.odds,
    updated_at = now();
  return public.settle_finished_bets();
end;
$$;

create or replace function public.sync_football_results(p_results jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
begin
  if jsonb_typeof(p_results) <> 'array' then raise exception 'Invalid provider results'; end if;
  update public.football_matches f set
    home_score = coalesce(x.home_score, f.home_score),
    away_score = coalesce(x.away_score, f.away_score),
    completed = f.completed or x.completed,
    updated_at = now()
  from jsonb_to_recordset(p_results) as x(id text, home_score integer, away_score integer, completed boolean)
  where f.id = x.id;
  return public.settle_finished_bets();
end;
$$;

create or replace function public.sync_football_btts(p_event_id text, p_yes numeric, p_no numeric)
returns void
language sql
security definer
set search_path = public
as $$
  update public.football_matches set
    odds = jsonb_set(odds, '{btts}', jsonb_build_object('yes', p_yes, 'no', p_no), true),
    updated_at = now()
  where id = p_event_id and not completed;
$$;

revoke all on function public.place_bet(numeric, text, jsonb, boolean) from public, anon;
revoke all on function public.request_deposit(numeric, text, text, text) from public, anon;
revoke all on function public.request_withdrawal(numeric, text, text) from public, anon;
revoke all on function public.cash_out_bet(uuid) from public, anon;
grant execute on function public.place_bet(numeric, text, jsonb, boolean) to authenticated;
grant execute on function public.request_deposit(numeric, text, text, text) to authenticated;
grant execute on function public.request_withdrawal(numeric, text, text) to authenticated;
grant execute on function public.cash_out_bet(uuid) to authenticated;
revoke all on function public.selection_won(jsonb, integer, integer) from public, anon, authenticated;
revoke all on function public.settle_finished_bets() from public, anon, authenticated;
revoke all on function public.sync_football_matches(jsonb) from public, anon, authenticated;
revoke all on function public.sync_football_results(jsonb) from public, anon, authenticated;
revoke all on function public.sync_football_btts(text, numeric, numeric) from public, anon, authenticated;
grant execute on function public.selection_won(jsonb, integer, integer) to service_role;
grant execute on function public.settle_finished_bets() to service_role;
grant execute on function public.sync_football_matches(jsonb) to service_role;
grant execute on function public.sync_football_results(jsonb) to service_role;
grant execute on function public.sync_football_btts(text, numeric, numeric) to service_role;

insert into storage.buckets (id, name, public) values ('payment-proofs', 'payment-proofs', false)
on conflict (id) do update set public = false;
drop policy if exists "payment_proofs_read_own" on storage.objects;
create policy "payment_proofs_read_own" on storage.objects for select to authenticated
using (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "payment_proofs_upload_own" on storage.objects;
create policy "payment_proofs_upload_own" on storage.objects for insert to authenticated
with check (bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles') then
    alter publication supabase_realtime add table public.profiles;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bets') then
    alter publication supabase_realtime add table public.bets;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'transactions') then
    alter publication supabase_realtime add table public.transactions;
  end if;
end $$;

-- Shared provider budget: one refresh attempt per two hours for ALL visitors.
-- Apply this block as owner before deploying the cached football reader.
create table if not exists public.football_refresh_cache (
  id boolean primary key default true check (id),
  next_refresh_at timestamptz not null default '-infinity',
  claim_token uuid,
  snapshot jsonb
);
revoke all on public.football_refresh_cache from public, anon, authenticated;
grant all on public.football_refresh_cache to service_role;
alter table public.football_refresh_cache enable row level security;
insert into public.football_refresh_cache (id) values (true) on conflict do nothing;

create or replace function public.claim_football_refresh()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_cache public.football_refresh_cache%rowtype;
  v_token uuid;
begin
  select * into v_cache from public.football_refresh_cache where id = true for update;
  if v_cache.next_refresh_at <= clock_timestamp() then
    v_token := gen_random_uuid();
    update public.football_refresh_cache set claim_token = v_token,
      next_refresh_at = clock_timestamp() + interval '2 hours' where id = true;
  end if;
  return jsonb_build_object('token', v_token, 'snapshot', v_cache.snapshot);
end;
$$;

create or replace function public.complete_football_refresh(p_token uuid, p_matches jsonb, p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_token uuid;
  v_settled integer;
  v_snapshot jsonb;
begin
  select claim_token into v_token from public.football_refresh_cache where id = true for update;
  if v_token is null or v_token is distinct from p_token then raise exception 'Expired refresh claim'; end if;
  if jsonb_typeof(p_matches) <> 'array' or jsonb_typeof(p_rows) <> 'array' then raise exception 'Invalid provider snapshot'; end if;
  v_settled := public.sync_football_matches(p_rows);
  v_snapshot := jsonb_build_object('matches', p_matches, 'updatedAt', clock_timestamp());
  update public.football_refresh_cache set snapshot = v_snapshot, claim_token = null where id = true;
  return v_snapshot || jsonb_build_object('settled', v_settled);
end;
$$;
revoke all on function public.claim_football_refresh() from public, anon, authenticated;
revoke all on function public.complete_football_refresh(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.claim_football_refresh() to service_role;
grant execute on function public.complete_football_refresh(uuid, jsonb, jsonb) to service_role;
