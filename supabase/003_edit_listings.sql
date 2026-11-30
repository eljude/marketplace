-- Lets sellers edit their listing without logging in.
-- Each listing stores a SHA-256 hash of a secret edit key. The key itself only lives in
-- the seller's browser (and their private edit link); the database never sees it in plain text.

alter table public.listings add column if not exists edit_token_hash text;

-- Visitors still can't UPDATE listings directly (there is no update policy).
-- Edits go through this function, which only works with the right key.
create or replace function public.update_listing(
  p_id uuid,
  p_key text,
  p_title text,
  p_description text,
  p_price numeric,
  p_category text,
  p_seller_email text,
  p_seller_name text,
  p_location text,
  p_image_url text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.listings
     set title = trim(p_title),
         description = coalesce(trim(p_description), ''),
         price = p_price,
         category = p_category,
         seller_email = trim(p_seller_email),
         seller_name = nullif(trim(p_seller_name), ''),
         location = nullif(trim(p_location), ''),
         image_url = p_image_url
   where id = p_id
     and edit_token_hash is not null
     and edit_token_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex');

  if not found then
    raise exception 'This edit link is not valid for this listing.' using errcode = '28000';
  end if;
end;
$$;

revoke all on function public.update_listing(uuid, text, text, text, numeric, text, text, text, text, text) from public;
grant execute on function public.update_listing(uuid, text, text, text, numeric, text, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

-- Give listings created before this change an edit key, and show their private edit paths.
-- Put your site address in front of each path, e.g. https://your-site.vercel.app/listings/…/edit#key=…
-- (Rows only appear the first time you run this.)
with keys as (
  select id,
         replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') as edit_key
    from public.listings
   where edit_token_hash is null
)
update public.listings l
   set edit_token_hash = encode(sha256(convert_to(keys.edit_key, 'UTF8')), 'hex')
  from keys
 where l.id = keys.id
returning l.title, '/listings/' || l.id || '/edit#key=' || keys.edit_key as private_edit_path;
