-- Run this once in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query).

-- 1. Listings ---------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  price numeric(12, 2) not null check (price >= 0),
  category text not null check (category in (
    'vehicles', 'property-rentals', 'apparel', 'beauty-skincare', 'electronics', 'entertainment',
    'family', 'free-stuff', 'garden-outdoor', 'hobbies', 'home-goods',
    'home-improvement', 'musical-instruments', 'office-supplies',
    'pet-supplies', 'sporting-goods', 'toys-games', 'other'
  )),
  seller_email text not null check (seller_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  seller_name text check (char_length(seller_name) <= 60),
  location text check (char_length(location) <= 80),
  image_url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.update_updated_at_column()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists update_listings_updated_at on public.listings;
create trigger update_listings_updated_at before update on public.listings
  for each row execute function public.update_updated_at_column();

create index if not exists listings_category_created_idx
  on public.listings (category, created_at desc);
create index if not exists listings_created_idx
  on public.listings (created_at desc);

-- 2. Messages (buyer -> seller) --------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_name text check (char_length(buyer_name) <= 60),
  buyer_email text not null check (buyer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  seller_email text not null,
  message text not null check (char_length(trim(message)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists messages_listing_idx on public.messages (listing_id);

-- 3. Row Level Security (no login: anyone can browse and post) -------------
alter table public.listings enable row level security;
alter table public.messages enable row level security;

grant select, insert on public.listings to anon, authenticated;
-- Messages are write-only for visitors: nobody can read other buyers' messages.
grant insert on public.messages to anon, authenticated;

drop policy if exists "Anyone can read listings" on public.listings;
create policy "Anyone can read listings"
  on public.listings for select to anon, authenticated using (true);

drop policy if exists "Anyone can create listings" on public.listings;
create policy "Anyone can create listings"
  on public.listings for insert to anon, authenticated with check (true);

drop policy if exists "Anyone can message a seller" on public.messages;
create policy "Anyone can message a seller"
  on public.messages for insert to anon, authenticated with check (true);

-- 4. Photo storage: public bucket, 5 MB images only -------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/gif', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Anyone can upload listing images" on storage.objects;
create policy "Anyone can upload listing images"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'listing-images');

drop policy if exists "Anyone can view listing images" on storage.objects;
create policy "Anyone can view listing images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'listing-images');

notify pgrst, 'reload schema';
