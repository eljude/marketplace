-- Adds the "Beauty & Skincare" category to an existing database.
-- (Fresh installs get it from schema.sql.)
alter table public.listings drop constraint if exists listings_category_check;
alter table public.listings add constraint listings_category_check check (category in (
  'vehicles', 'property-rentals', 'apparel', 'beauty-skincare', 'electronics',
  'entertainment', 'family', 'free-stuff', 'garden-outdoor', 'hobbies',
  'home-goods', 'home-improvement', 'musical-instruments', 'office-supplies',
  'pet-supplies', 'sporting-goods', 'toys-games', 'other'
));
