-- Stripe Connect: sellers get paid, buyers can Buy Now, listings get marked Sold.
-- Run once in the Supabase SQL Editor.

-- 1. Sellers: one Stripe connected account per seller email (no login, so email identifies the seller).
create table if not exists public.sellers (
  email text primary key check (email = lower(email)),
  stripe_account_id text not null unique,
  charges_enabled boolean not null default false,
  details_submitted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Orders: one row per Checkout Session; the webhook flips it to paid.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  stripe_account_id text not null,
  stripe_session_id text not null unique,
  stripe_payment_intent_id text,
  amount_total integer not null,      -- in cents
  application_fee integer not null,   -- platform fee, in cents
  currency text not null default 'usd',
  buyer_email text,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists orders_listing_idx on public.orders (listing_id);

-- 3. Listings: when it was sold (null = still available). Readable by everyone.
alter table public.listings add column if not exists sold_at timestamptz;

-- 4. Security: sellers and orders are written only by the server (service role key).
--    RLS on with no policies = visitors can neither read nor write them.
alter table public.sellers enable row level security;
alter table public.orders enable row level security;
revoke all on public.sellers from anon, authenticated;
revoke all on public.orders from anon, authenticated;

notify pgrst, 'reload schema';
