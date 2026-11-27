-- Add optional product image URL to purchases
alter table public.purchases
  add column if not exists image_url text;

