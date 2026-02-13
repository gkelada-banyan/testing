-- ============================================
-- Worship World - Initial Database Migration
-- ============================================
-- Run this in Supabase SQL Editor or via CLI:
--   supabase db push

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- ============================================
-- PROFILES (extends Supabase auth.users)
-- ============================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- ============================================
-- CREDIT BALANCES
-- ============================================
create table public.credit_balances (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

alter table public.credit_balances enable row level security;

create policy "Users can view own balance"
  on public.credit_balances for select using (auth.uid() = user_id);

-- ============================================
-- CREDIT LEDGER (immutable log)
-- ============================================
create table public.credit_ledger (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null, -- positive = credit, negative = debit
  reason text not null,    -- 'purchase', 'generation', 'download', 'refund', 'admin_grant'
  metadata jsonb default '{}',
  created_at timestamptz not null default now()
);

alter table public.credit_ledger enable row level security;

create policy "Users can view own ledger"
  on public.credit_ledger for select using (auth.uid() = user_id);

-- ============================================
-- LIBRARY ITEMS
-- ============================================
create table public.library_items (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  type text not null check (type in ('hymn', 'bible')),
  created_by uuid not null references public.profiles(id) on delete cascade,
  preview_text text,
  metadata jsonb default '{}',
  storage_key text not null,
  file_size integer not null default 0,
  download_count integer not null default 0,
  tags text[] default '{}',
  created_at timestamptz not null default now()
);

alter table public.library_items enable row level security;

-- Anyone can browse library metadata
create policy "Library items are viewable by everyone"
  on public.library_items for select using (true);

-- Authenticated users can insert
create policy "Authenticated users can create library items"
  on public.library_items for insert
  with check (auth.uid() = created_by);

-- ============================================
-- DOWNLOADS
-- ============================================
create table public.downloads (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.downloads enable row level security;

create policy "Users can view own downloads"
  on public.downloads for select using (auth.uid() = user_id);

create policy "Authenticated users can insert downloads"
  on public.downloads for insert
  with check (auth.uid() = user_id);

-- ============================================
-- GENERATIONS
-- ============================================
create table public.generations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('hymn', 'bible')),
  input_data jsonb not null default '{}',
  library_item_id uuid references public.library_items(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  created_at timestamptz not null default now()
);

alter table public.generations enable row level security;

create policy "Users can view own generations"
  on public.generations for select using (auth.uid() = user_id);

create policy "Authenticated users can insert generations"
  on public.generations for insert
  with check (auth.uid() = user_id);

create policy "Users can update own generations"
  on public.generations for update using (auth.uid() = user_id);

-- ============================================
-- STRIPE EVENTS (idempotency)
-- ============================================
create table public.stripe_events (
  event_id text primary key,
  processed_at timestamptz not null default now()
);

-- ============================================
-- FUNCTION: Auto-create profile on signup
-- ============================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));

  insert into public.credit_balances (user_id, balance)
  values (new.id, 3); -- 3 free credits on signup

  insert into public.credit_ledger (user_id, amount, reason, metadata)
  values (new.id, 3, 'signup_bonus', '{"note": "Welcome bonus"}');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================
-- FUNCTION: Deduct credits (transactional)
-- Returns true if deduction succeeded, false if insufficient balance
-- ============================================
create or replace function public.deduct_credits(
  p_user_id uuid,
  p_amount integer,
  p_reason text,
  p_metadata jsonb default '{}'
)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  v_current_balance integer;
begin
  -- Lock the row for update to prevent race conditions
  select balance into v_current_balance
  from public.credit_balances
  where user_id = p_user_id
  for update;

  if v_current_balance is null or v_current_balance < p_amount then
    return false;
  end if;

  update public.credit_balances
  set balance = balance - p_amount, updated_at = now()
  where user_id = p_user_id;

  insert into public.credit_ledger (user_id, amount, reason, metadata)
  values (p_user_id, -p_amount, p_reason, p_metadata);

  return true;
end;
$$;

-- ============================================
-- FUNCTION: Add credits
-- ============================================
create or replace function public.add_credits(
  p_user_id uuid,
  p_amount integer,
  p_reason text,
  p_metadata jsonb default '{}'
)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.credit_balances
  set balance = balance + p_amount, updated_at = now()
  where user_id = p_user_id;

  -- If row doesn't exist, create it
  if not found then
    insert into public.credit_balances (user_id, balance)
    values (p_user_id, p_amount);
  end if;

  insert into public.credit_ledger (user_id, amount, reason, metadata)
  values (p_user_id, p_amount, p_reason, p_metadata);
end;
$$;

-- ============================================
-- FUNCTION: Increment download count
-- ============================================
create or replace function public.increment_download_count(p_item_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  update public.library_items
  set download_count = download_count + 1
  where id = p_item_id;
end;
$$;

-- ============================================
-- INDEXES
-- ============================================
create index idx_library_items_type on public.library_items(type);
create index idx_library_items_created_at on public.library_items(created_at desc);
create index idx_library_items_created_by on public.library_items(created_by);
create index idx_library_items_download_count on public.library_items(download_count desc);
create index idx_credit_ledger_user_id on public.credit_ledger(user_id);
create index idx_downloads_user_id on public.downloads(user_id);
create index idx_generations_user_id on public.generations(user_id);
