-- ReturnRadar Phase 2: policy_presets enhancements, initial provisional presets,
-- deadline provenance columns, and atomic purchase+deadlines RPCs.

-- 1. Enhance policy_presets
alter table public.policy_presets
  add column if not exists exchange_days integer check (exchange_days >= 0),
  add column if not exists policy_type text check (policy_type in ('return','replacement','exchange','mixed','unknown')),
  add column if not exists confidence_level text not null default 'provisional' check (confidence_level in ('verified','provisional','unverified')),
  add column if not exists is_verified boolean not null default false,
  add column if not exists source_url text,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

alter table public.policy_presets
  drop constraint if exists policy_presets_return_days_check,
  add constraint policy_presets_return_days_check check (return_days is null or return_days >= 0);

alter table public.policy_presets
  drop constraint if exists policy_presets_replacement_days_check,
  add constraint policy_presets_replacement_days_check check (replacement_days is null or replacement_days >= 0);

alter table public.policy_presets
  drop constraint if exists policy_presets_warranty_months_check,
  add constraint policy_presets_warranty_months_check check (default_warranty_months is null or default_warranty_months >= 0);

create unique index if not exists idx_policy_presets_seller_category
  on public.policy_presets (lower(seller), lower(coalesce(category, '')));

create index if not exists idx_policy_presets_seller on public.policy_presets (lower(seller));
create index if not exists idx_policy_presets_category on public.policy_presets (lower(category));

-- Normal authenticated users can only read active presets
drop policy if exists "policy_presets_select_authenticated" on public.policy_presets;
create policy "policy_presets_select_authenticated" on public.policy_presets
  for select to authenticated using (is_active = true);

-- 2. Enhance deadlines with date_basis, provenance, and manual override flag
alter table public.deadlines
  add column if not exists date_basis text not null default 'purchase_date'
    check (date_basis in ('purchase_date','delivery_date','custom')),
  add column if not exists source_url text,
  add column if not exists confidence_level text
    check (confidence_level is null or confidence_level in ('verified','provisional','unverified')),
  add column if not exists is_manual boolean not null default false;

-- 3. Insert 9 initial provisional policy presets (verified_at = null, is_verified = false)
insert into public.policy_presets (
  seller,
  category,
  return_days,
  replacement_days,
  exchange_days,
  default_warranty_months,
  policy_type,
  confidence_level,
  is_verified,
  source_url,
  note,
  verified_at
) values
(
  'Amazon India',
  'Electronics',
  null,
  7,
  null,
  null,
  'replacement',
  'provisional',
  false,
  'https://www.amazon.in/gp/help/customer/display.html?nodeId=GEZPMUPVESVWYVAT',
  'Provisional suggestion: many electronics on Amazon India are 7-day replacement only from delivery; exact window and refund eligibility vary by product listing.',
  null
),
(
  'Amazon India',
  'Fashion',
  10,
  null,
  null,
  null,
  'return',
  'provisional',
  false,
  'https://www.amazon.in/gp/help/customer/display.html?nodeId=GEZPMUPVESVWYVAT',
  'Provisional suggestion: standard fashion items often carry a 10-day return/exchange window from delivery; innerwear and select items may be non-returnable.',
  null
),
(
  'Amazon India',
  'Appliances',
  null,
  7,
  null,
  null,
  'replacement',
  'provisional',
  false,
  'https://www.amazon.in/gp/help/customer/display.html?nodeId=GEZPMUPVESVWYVAT',
  'Provisional suggestion: large appliances are typically replacement-only within 7 days of delivery and may require brand technician verification.',
  null
),
(
  'Flipkart',
  'Electronics',
  null,
  7,
  null,
  null,
  'replacement',
  'provisional',
  false,
  'https://www.flipkart.com/pages/returnpolicy',
  'Provisional suggestion: many electronics on Flipkart are 7-day replacement only from delivery; actual window depends on the product page.',
  null
),
(
  'Flipkart',
  'Fashion',
  10,
  null,
  null,
  null,
  'return',
  'provisional',
  false,
  'https://www.flipkart.com/pages/returnpolicy',
  'Provisional suggestion: standard lifestyle/fashion items often carry a 10-day return/exchange window from delivery; hygiene items are excluded.',
  null
),
(
  'Flipkart',
  'Appliances',
  null,
  7,
  null,
  null,
  'replacement',
  'provisional',
  false,
  'https://www.flipkart.com/pages/returnpolicy',
  'Provisional suggestion: appliances are typically 7-day replacement only from delivery or authorized installation.',
  null
),
(
  'Myntra',
  'Fashion',
  14,
  null,
  null,
  null,
  'return',
  'provisional',
  false,
  'https://www.myntra.com/faqs#returns',
  'Provisional suggestion: standard apparel and footwear often carry a 14-day return/exchange window from delivery; some categories (jewellery/sale) have shorter windows.',
  null
),
(
  'Croma',
  'Electronics',
  null,
  7,
  null,
  null,
  'replacement',
  'provisional',
  false,
  'https://www.croma.com/cancellation-and-return-policy',
  'Provisional suggestion: online electronics orders are typically 7-day replacement only for defects/DOA from delivery; store pickup windows may be shorter.',
  null
),
(
  'Croma',
  'Appliances',
  null,
  7,
  null,
  null,
  'replacement',
  'provisional',
  false,
  'https://www.croma.com/cancellation-and-return-policy',
  'Provisional suggestion: appliances are typically 7-day replacement only for defects/damage from delivery; packaging/installation terms apply.',
  null
)
on conflict do nothing;

-- 4. Atomic RPC: create purchase + deadlines in one transaction
create or replace function public.create_purchase_with_deadlines(
  p_product_name text,
  p_seller text,
  p_category text,
  p_price_paise integer,
  p_purchase_date date,
  p_delivery_date date,
  p_notes text,
  p_deadlines jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_purchase_id uuid;
  v_item jsonb;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  insert into public.purchases (
    user_id,
    product_name,
    seller,
    category,
    price_paise,
    purchase_date,
    delivery_date,
    notes
  ) values (
    v_user_id,
    p_product_name,
    p_seller,
    p_category,
    p_price_paise,
    p_purchase_date,
    p_delivery_date,
    p_notes
  )
  returning id into v_purchase_id;

  for v_item in select * from jsonb_array_elements(coalesce(p_deadlines, '[]'::jsonb))
  loop
    insert into public.deadlines (
      purchase_id,
      user_id,
      type,
      label,
      start_date,
      due_date,
      status,
      from_preset,
      date_basis,
      source_url,
      confidence_level,
      is_manual
    ) values (
      v_purchase_id,
      v_user_id,
      (v_item ->> 'type')::public.deadline_type,
      nullif(v_item ->> 'label', ''),
      (v_item ->> 'start_date')::date,
      (v_item ->> 'due_date')::date,
      coalesce((v_item ->> 'status')::public.deadline_status, 'open'::public.deadline_status),
      coalesce((v_item ->> 'from_preset')::boolean, false),
      coalesce(v_item ->> 'date_basis', 'purchase_date'),
      nullif(v_item ->> 'source_url', ''),
      nullif(v_item ->> 'confidence_level', ''),
      coalesce((v_item ->> 'is_manual')::boolean, false)
    );
  end loop;

  return v_purchase_id;
end;
$$;

-- 5. Atomic RPC: update purchase + deadlines in one transaction
create or replace function public.update_purchase_with_deadlines(
  p_purchase_id uuid,
  p_product_name text,
  p_seller text,
  p_category text,
  p_price_paise integer,
  p_purchase_date date,
  p_delivery_date date,
  p_notes text,
  p_deadlines jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_updated_id uuid;
  v_item jsonb;
  v_keep_ids uuid[] := '{}';
  v_item_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  update public.purchases
  set
    product_name = p_product_name,
    seller = p_seller,
    category = p_category,
    price_paise = p_price_paise,
    purchase_date = p_purchase_date,
    delivery_date = p_delivery_date,
    notes = p_notes
  where id = p_purchase_id
    and user_id = v_user_id
  returning id into v_updated_id;

  if v_updated_id is null then
    raise exception 'Purchase not found';
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_deadlines, '[]'::jsonb))
  loop
    v_item_id := nullif(v_item ->> 'id', '')::uuid;
    if v_item_id is not null then
      update public.deadlines
      set
        type = (v_item ->> 'type')::public.deadline_type,
        label = nullif(v_item ->> 'label', ''),
        start_date = (v_item ->> 'start_date')::date,
        due_date = (v_item ->> 'due_date')::date,
        status = coalesce((v_item ->> 'status')::public.deadline_status, status),
        from_preset = coalesce((v_item ->> 'from_preset')::boolean, false),
        date_basis = coalesce(v_item ->> 'date_basis', 'purchase_date'),
        source_url = nullif(v_item ->> 'source_url', ''),
        confidence_level = nullif(v_item ->> 'confidence_level', ''),
        is_manual = coalesce((v_item ->> 'is_manual')::boolean, false)
      where id = v_item_id
        and purchase_id = p_purchase_id
        and user_id = v_user_id;

      v_keep_ids := array_append(v_keep_ids, v_item_id);
    else
      insert into public.deadlines (
        purchase_id,
        user_id,
        type,
        label,
        start_date,
        due_date,
        status,
        from_preset,
        date_basis,
        source_url,
        confidence_level,
        is_manual
      ) values (
        p_purchase_id,
        v_user_id,
        (v_item ->> 'type')::public.deadline_type,
        nullif(v_item ->> 'label', ''),
        (v_item ->> 'start_date')::date,
        (v_item ->> 'due_date')::date,
        coalesce((v_item ->> 'status')::public.deadline_status, 'open'::public.deadline_status),
        coalesce((v_item ->> 'from_preset')::boolean, false),
        coalesce(v_item ->> 'date_basis', 'purchase_date'),
        nullif(v_item ->> 'source_url', ''),
        nullif(v_item ->> 'confidence_level', ''),
        coalesce((v_item ->> 'is_manual')::boolean, false)
      )
      returning id into v_item_id;

      v_keep_ids := array_append(v_keep_ids, v_item_id);
    end if;
  end loop;

  delete from public.deadlines
  where purchase_id = p_purchase_id
    and user_id = v_user_id
    and not (id = any(v_keep_ids));

  return p_purchase_id;
end;
$$;

grant execute on function public.create_purchase_with_deadlines(
  text, text, text, integer, date, date, text, jsonb
) to authenticated;

grant execute on function public.update_purchase_with_deadlines(
  uuid, text, text, text, integer, date, date, text, jsonb
) to authenticated;

