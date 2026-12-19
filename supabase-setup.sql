-- 4-3-3 BET / KT PLC: run once in Supabase → SQL Editor as the project owner.
-- This script keeps account rows private, creates missing columns, and makes
-- wallet debits + ticket + transaction writes atomic. No service key is used by the app.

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

alter table public.profiles enable row level security;
alter table public.bets enable row level security;
alter table public.transactions enable row level security;
revoke all on public.profiles, public.bets, public.transactions from anon;
revoke all on public.profiles, public.bets, public.transactions from authenticated;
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
  v_pct numeric := 0;
  v_base numeric;
  v_potential numeric;
  v_count integer;
  v_sel jsonb;
begin
  if v_uid is null then raise exception 'Please log in to place a bet'; end if;
  if p_kind not in ('sport', 'virtual', 'jackpot') then raise exception 'Invalid ticket type'; end if;
  if jsonb_typeof(p_selections) <> 'array' then raise exception 'Invalid selections'; end if;
  select jsonb_array_length(p_selections) into v_count;
  if v_count < 1 or v_count > 30 then raise exception 'Invalid number of selections'; end if;
  if p_kind = 'jackpot' and (v_count <> 11 or p_stake <> 100) then raise exception 'Jackpot requires 11 picks and exactly 100 ETB'; end if;
  if p_kind <> 'jackpot' and (p_stake < 10 or p_stake > 1000000) then raise exception 'Invalid stake'; end if;

  for v_sel in select value from jsonb_array_elements(p_selections) loop
    if coalesce((v_sel ->> 'odd')::numeric, 0) < 1 or (v_sel ->> 'odd')::numeric > 1000 then raise exception 'Invalid odd'; end if;
    v_odds := v_odds * (v_sel ->> 'odd')::numeric;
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

  select balance, free_bet into v_balance, v_free from public.profiles where id = v_uid for update;
  if not found then raise exception 'Profile not found'; end if;
  if p_free then
    if v_free < p_stake then raise exception 'Insufficient Free Bet balance'; end if;
    update public.profiles set free_bet = free_bet - p_stake, updated_at = now() where id = v_uid;
  else
    if v_balance < p_stake then raise exception 'Insufficient balance. Please deposit.'; end if;
    update public.profiles set balance = balance - p_stake, updated_at = now() where id = v_uid;
  end if;

  v_ticket := '433-' || lpad((floor(random() * 900000 + 100000))::integer::text, 6, '0');
  insert into public.bets (id, user_id, ticket_number, kind, stake, odds, bonus_pct, potential, selections, free)
  values (v_id, v_uid, v_ticket, p_kind, p_stake, v_odds, v_pct, v_potential, p_selections, p_free);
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

revoke all on function public.place_bet(numeric, text, jsonb, boolean) from public, anon;
revoke all on function public.request_deposit(numeric, text, text, text) from public, anon;
revoke all on function public.request_withdrawal(numeric, text, text) from public, anon;
revoke all on function public.cash_out_bet(uuid) from public, anon;
grant execute on function public.place_bet(numeric, text, jsonb, boolean) to authenticated;
grant execute on function public.request_deposit(numeric, text, text, text) to authenticated;
grant execute on function public.request_withdrawal(numeric, text, text) to authenticated;
grant execute on function public.cash_out_bet(uuid) to authenticated;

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
