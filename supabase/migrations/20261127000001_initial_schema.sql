-- ReturnRadar initial schema (Phase 1)

-- Enums
create type public.deadline_type as enum (
  'return',
  'replacement',
  'warranty',
  'extended_warranty',
  'custom'
);

create type public.deadline_status as enum (
  'open',
  'done',
  'expired',
  'dismissed'
);

create type public.purchase_status as enum (
  'active',
  'returned',
  'archived'
);

create type public.reminder_channel as enum (
  'email',
  'push'
);

create type public.reminder_status as enum (
  'pending',
  'processing',
  'sent',
  'failed',
  'cancelled'
);

-- Tables
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  timezone text not null default 'Asia/Kolkata',
  email_reminders boolean not null default true,
  push_reminders boolean not null default true,
  return_offsets integer[] not null default '{3,1,0}',
  warranty_offsets integer[] not null default '{30,7}',
  created_at timestamptz not null default now()
);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  product_name text not null,
  seller text,
  category text,
  price_paise integer check (price_paise >= 0),
  purchase_date date not null,
  delivery_date date,
  notes text,
  status public.purchase_status not null default 'active',
  created_at timestamptz not null default now()
);

create table public.deadlines (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  type public.deadline_type not null,
  label text,
  start_date date not null,
  due_date date not null,
  status public.deadline_status not null default 'open',
  from_preset boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  storage_path text not null,
  doc_type text not null default 'invoice',
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  deadline_id uuid not null references public.deadlines on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  remind_at timestamptz not null,
  channel public.reminder_channel not null,
  status public.reminder_status not null default 'pending',
  claimed_at timestamptz,
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  unique (deadline_id, remind_at, channel)
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table public.policy_presets (
  id uuid primary key default gen_random_uuid(),
  seller text not null,
  category text,
  return_days integer,
  replacement_days integer,
  default_warranty_months integer,
  note text,
  verified_at date,
  created_at timestamptz not null default now()
);

-- Indexes
create index idx_purchases_user_created on public.purchases (user_id, created_at desc);
create index idx_deadlines_user_status_due on public.deadlines (user_id, status, due_date);
create index idx_deadlines_purchase on public.deadlines (purchase_id);
create index idx_documents_purchase on public.documents (purchase_id);
create index idx_reminders_due on public.reminders (status, remind_at);
create index idx_push_subscriptions_user on public.push_subscriptions (user_id);

-- Auto-create profile on auth.users insert
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.purchases enable row level security;
alter table public.deadlines enable row level security;
alter table public.documents enable row level security;
alter table public.reminders enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.policy_presets enable row level security;

-- profiles (uses id = auth.uid())
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using (id = auth.uid());

-- purchases
create policy "purchases_select_own" on public.purchases
  for select to authenticated using (user_id = auth.uid());
create policy "purchases_insert_own" on public.purchases
  for insert to authenticated with check (user_id = auth.uid());
create policy "purchases_update_own" on public.purchases
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "purchases_delete_own" on public.purchases
  for delete to authenticated using (user_id = auth.uid());

-- deadlines
create policy "deadlines_select_own" on public.deadlines
  for select to authenticated using (user_id = auth.uid());
create policy "deadlines_insert_own" on public.deadlines
  for insert to authenticated with check (user_id = auth.uid());
create policy "deadlines_update_own" on public.deadlines
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "deadlines_delete_own" on public.deadlines
  for delete to authenticated using (user_id = auth.uid());

-- documents
create policy "documents_select_own" on public.documents
  for select to authenticated using (user_id = auth.uid());
create policy "documents_insert_own" on public.documents
  for insert to authenticated with check (user_id = auth.uid());
create policy "documents_update_own" on public.documents
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "documents_delete_own" on public.documents
  for delete to authenticated using (user_id = auth.uid());

-- reminders
create policy "reminders_select_own" on public.reminders
  for select to authenticated using (user_id = auth.uid());
create policy "reminders_insert_own" on public.reminders
  for insert to authenticated with check (user_id = auth.uid());
create policy "reminders_update_own" on public.reminders
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reminders_delete_own" on public.reminders
  for delete to authenticated using (user_id = auth.uid());

-- push_subscriptions
create policy "push_subscriptions_select_own" on public.push_subscriptions
  for select to authenticated using (user_id = auth.uid());
create policy "push_subscriptions_insert_own" on public.push_subscriptions
  for insert to authenticated with check (user_id = auth.uid());
create policy "push_subscriptions_update_own" on public.push_subscriptions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "push_subscriptions_delete_own" on public.push_subscriptions
  for delete to authenticated using (user_id = auth.uid());

-- policy_presets (read-only for authenticated users)
create policy "policy_presets_select_authenticated" on public.policy_presets
  for select to authenticated using (true);

