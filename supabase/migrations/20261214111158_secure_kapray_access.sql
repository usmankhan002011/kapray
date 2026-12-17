-- Keep existing service-role jobs working. New application objects require explicit grants.
revoke create on schema public from public, anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
-- PostgreSQL's implicit PUBLIC execute grant is global, not per-schema.
alter default privileges for role postgres revoke execute on functions from public;

create schema if not exists kapray_private;
revoke all on schema kapray_private from public, anon, authenticated;
grant usage on schema kapray_private to authenticated;

alter table public.fabric_types enable row level security;
alter table public.vendor enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.vendor_reviews enable row level security;
alter table public.storage_delete_queue enable row level security;

revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Never expose queue/trigger helpers as API endpoints. All table references are qualified.
alter function public.next_vendor_product_seq(bigint) set search_path = '';
alter function public.orders_assign_order_no() set search_path = '';
alter function public.products_assign_code() set search_path = '';
alter function public.products_enforce_made_on_order_inventory() set search_path = '';
alter function public.queue_vendor_storage_cleanup() set search_path = '';
alter function public.set_updated_at() set search_path = '';
alter function public.enqueue_storage_delete(text,text,text,bigint,text) set search_path = '';
alter function public.enqueue_storage_delete_prefix(text,text,text,bigint,text) set search_path = '';
alter function public.queue_deleted_product_storage() set search_path = '';
alter function public.queue_deleted_vendor_storage() set search_path = '';
alter function public.set_storage_delete_queue_updated_at() set search_path = '';

grant select on public.dress_types, public.fabric_types, public.origin_cities,
  public.price_bands, public.price_buckets, public.wear_states, public.work_densities,
  public.work_types to anon, authenticated;
create policy active_fabrics on public.fabric_types for select to anon, authenticated
  using (is_active);

-- Keep the foreign key joins in the app, but never grant buyer access to contact
-- details, exact addresses, certificates or either account identifier.
grant select (id, created_at, shop_name, profile_image_path, banner_path,
  shop_image_paths, shop_video_paths, status, offers_dyeing, offers_tailoring,
  exports_enabled, export_regions, tailoring_options) on public.vendor to anon, authenticated;
grant insert (auth_user_id, owner_user_id, name, shop_name, location, email, mobile,
  landline, address, location_url, status, offers_dyeing, offers_tailoring,
  exports_enabled, export_regions, tailoring_options, additional_mobile_numbers,
  additional_landline_numbers),
  update (name, shop_name, location, email, mobile, landline, address, location_url,
  profile_image_path, banner_path, certificate_paths, shop_image_paths, shop_video_paths,
  status, offers_dyeing, offers_tailoring, exports_enabled, export_regions,
  tailoring_options, additional_mobile_numbers, additional_landline_numbers)
  on public.vendor to authenticated;

-- Security barriers apply the identity check before client filters on private columns.
create view kapray_private.owned_vendor with (security_barrier = true) as
  select v.* from public.vendor v
  where v.auth_user_id = (select auth.uid()) and v.owner_user_id = v.auth_user_id;
create view public.my_vendor with (security_invoker = true) as
  select * from kapray_private.owned_vendor;
grant select on kapray_private.owned_vendor, public.my_vendor to authenticated;

-- Pending storefronts are browseable on staging. Never let a client self-approve,
-- unblock a suspended account, or change the identity bound to the shop.
create policy visible_shops_guest on public.vendor for select to anon
  using (status in ('pending','approved','active'));
create policy visible_shops_user on public.vendor for select to authenticated
  using (status in ('pending','approved','active') or auth_user_id = (select auth.uid()));
create policy register_shop on public.vendor for insert to authenticated
  with check (auth_user_id = (select auth.uid()) and owner_user_id = auth_user_id
    and status in ('draft','pending') and not coalesce((select auth.jwt()->>'is_anonymous')::boolean, false));
create policy edit_own_shop on public.vendor for update to authenticated
  using (auth_user_id = (select auth.uid()) and owner_user_id = auth_user_id
    and status in ('draft','pending','approved','active'))
  with check (auth_user_id = (select auth.uid()) and owner_user_id = auth_user_id);

create function kapray_private.guard_vendor_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and new.status is distinct from old.status
     and not (old.status = 'draft' and new.status is not distinct from 'pending') then
    raise insufficient_privilege using message = 'Only staff can change shop approval';
  end if;
  return new;
end;
$$;
create trigger vendor_status_guard before update of status on public.vendor
  for each row execute function kapray_private.guard_vendor_status();

-- This invoker lookup reads only the caller's own row, including for storage policies.
create function kapray_private.selling_vendor_id() returns bigint
language sql stable security invoker set search_path = '' as $$
  select id from kapray_private.owned_vendor where status in ('pending','approved','active')
$$;
grant execute on function kapray_private.selling_vendor_id() to authenticated;

grant select on public.products to anon, authenticated;
grant insert (vendor_id, title, inventory_qty, spec, price, media, made_on_order, product_category),
  update (title, inventory_qty, spec, price, media, made_on_order, product_category, updated_at)
  on public.products to authenticated;
create policy shop_products on public.products for select to anon, authenticated
  using (vendor_id in (select id from public.vendor));
create policy add_own_products on public.products for insert to authenticated
  with check (vendor_id = (select kapray_private.selling_vendor_id()));
create policy edit_own_products on public.products for update to authenticated
  using (vendor_id = (select kapray_private.selling_vendor_id()))
  with check (vendor_id = (select kapray_private.selling_vendor_id()));

create index orders_buyer_auth_user_idx on public.orders (buyer_auth_user_id);
grant select (id, created_at, order_no, status, vendor_id, buyer_auth_user_id, buyer_name,
  buyer_mobile, buyer_email, delivery_address, city, notes, product_id, product_code_snapshot,
  title_snapshot, spec_snapshot, price_snapshot, media_snapshot, currency, subtotal_pkr,
  delivery_pkr, discount_pkr, total_pkr, size_mode, selected_size, exact_measurements,
  courier_name, tracking_number),
  update (status, courier_name, tracking_number) on public.orders to authenticated;
create policy order_participants on public.orders for select to authenticated
  using (buyer_auth_user_id = (select auth.uid())
    or vendor_id = (select kapray_private.selling_vendor_id()));
create policy fulfill_own_orders on public.orders for update to authenticated
  using (vendor_id = (select kapray_private.selling_vendor_id()))
  with check (vendor_id = (select kapray_private.selling_vendor_id()));

-- Do not publish the buyer/order linkage alongside a public comment.
grant select (id, created_at, vendor_id, rating, comment, vendor_reply, is_public, is_hidden)
  on public.vendor_reviews to anon, authenticated;
grant insert (buyer_user_id, vendor_id, order_id, rating, comment)
  on public.vendor_reviews to authenticated;
create policy published_reviews on public.vendor_reviews for select to anon, authenticated
  using (is_public and not is_hidden and vendor_id in (select id from public.vendor));
create policy verified_review on public.vendor_reviews for insert to authenticated
  with check (buyer_user_id = (select auth.uid()) and exists (
    select 1 from public.orders o where o.id = vendor_reviews.order_id
      and o.vendor_id = vendor_reviews.vendor_id and o.status = 'delivered'
      and o.buyer_auth_user_id = (select auth.uid())
      and o.vendor_id is distinct from (select kapray_private.selling_vendor_id())
  ));
alter view public.vendor_review_summary set (security_invoker = true);
grant select on public.vendor_review_summary to anon, authenticated;
create view kapray_private.reviewed_orders with (security_barrier = true) as
  select order_id from public.vendor_reviews where buyer_user_id = (select auth.uid());
create view public.my_reviewed_orders with (security_invoker = true) as
  select order_id from kapray_private.reviewed_orders;
grant select on kapray_private.reviewed_orders, public.my_reviewed_orders to authenticated;

-- Keep the existing stock transaction behind one checked entry point. The older
-- overload must not remain callable. Never let a caller assign a different buyer.
alter function public.create_order_atomic_single_unit(bigint,uuid,text,text,text,text,text,text,text,text,jsonb,jsonb,jsonb,text,numeric,numeric,numeric,numeric,text,text,jsonb)
  set search_path = '';
alter function public.create_order_atomic_single_unit(bigint,uuid,text,text,text,text,text,text,text,text,jsonb,jsonb,jsonb,text,numeric,numeric,numeric,numeric,text,text,jsonb)
  set schema kapray_private;
alter function public.create_order_atomic_single_unit(bigint,uuid,text,text,text,text,text,text,text,text,jsonb,jsonb,jsonb,text,numeric,numeric,numeric,numeric,text,text,jsonb,text,text)
  set search_path = '';
alter function public.create_order_atomic_single_unit(bigint,uuid,text,text,text,text,text,text,text,text,jsonb,jsonb,jsonb,text,numeric,numeric,numeric,numeric,text,text,jsonb,text,text)
  set schema kapray_private;

create function kapray_private.place_order(
  p_product_id bigint, p_buyer_auth_user_id uuid, p_buyer_name text,
  p_buyer_mobile text, p_buyer_email text, p_delivery_address text,
  p_city text, p_notes text, p_product_code_snapshot text,
  p_title_snapshot text, p_spec_snapshot jsonb, p_price_snapshot jsonb,
  p_media_snapshot jsonb, p_currency text, p_subtotal_pkr numeric,
  p_delivery_pkr numeric, p_discount_pkr numeric, p_total_pkr numeric,
  p_size_mode text, p_selected_size text, p_exact_measurements jsonb,
  p_selected_variant_id text, p_selected_variant_size text
) returns table(ok boolean, order_id bigint, message text)
language plpgsql security definer set search_path = '' as $$
declare
  buyer uuid := auth.uid();
  item public.products;
begin
  if buyer is null or buyer is distinct from p_buyer_auth_user_id
     or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise insufficient_privilege using message = 'Sign in with your own buyer account';
  end if;

  select p.* into item from public.products p join public.vendor v on v.id = p.vendor_id
  where p.id = p_product_id and v.status in ('pending','approved','active')
    and v.auth_user_id <> buyer for update of p;
  if not found then
    return query select false, null::bigint, 'Product unavailable'::text;
    return;
  end if;
  if p_currency is distinct from 'PKR' or coalesce(p_subtotal_pkr,0) <= 0
     or coalesce(p_delivery_pkr,-1) < 0 or p_discount_pkr is distinct from 0
     or p_total_pkr is distinct from p_subtotal_pkr + p_delivery_pkr then
    return query select false, null::bigint, 'Invalid checkout amounts'::text;
    return;
  end if;

  return query select * from kapray_private.create_order_atomic_single_unit(
    item.id, buyer, p_buyer_name, p_buyer_mobile, p_buyer_email, p_delivery_address,
    p_city, p_notes, item.product_code, item.title, p_spec_snapshot, item.price,
    item.media, p_currency, p_subtotal_pkr, p_delivery_pkr, p_discount_pkr, p_total_pkr,
    p_size_mode, p_selected_size, p_exact_measurements, p_selected_variant_id, p_selected_variant_size
  );
end;
$$;

create function public.create_order_atomic_single_unit(
  p_product_id bigint, p_buyer_auth_user_id uuid, p_buyer_name text,
  p_buyer_mobile text, p_buyer_email text, p_delivery_address text,
  p_city text, p_notes text, p_product_code_snapshot text,
  p_title_snapshot text, p_spec_snapshot jsonb, p_price_snapshot jsonb,
  p_media_snapshot jsonb, p_currency text, p_subtotal_pkr numeric,
  p_delivery_pkr numeric, p_discount_pkr numeric, p_total_pkr numeric,
  p_size_mode text, p_selected_size text, p_exact_measurements jsonb,
  p_selected_variant_id text, p_selected_variant_size text
) returns table(ok boolean, order_id bigint, message text)
language sql security invoker set search_path = '' as $$
  select * from kapray_private.place_order(
    p_product_id, p_buyer_auth_user_id, p_buyer_name, p_buyer_mobile,
    p_buyer_email, p_delivery_address, p_city, p_notes,
    p_product_code_snapshot, p_title_snapshot, p_spec_snapshot, p_price_snapshot,
    p_media_snapshot, p_currency, p_subtotal_pkr, p_delivery_pkr,
    p_discount_pkr, p_total_pkr, p_size_mode, p_selected_size,
    p_exact_measurements, p_selected_variant_id, p_selected_variant_size
  )
$$;
revoke execute on all functions in schema kapray_private from public, anon;
grant execute on function kapray_private.place_order(bigint,uuid,text,text,text,text,text,text,text,text,jsonb,jsonb,jsonb,text,numeric,numeric,numeric,numeric,text,text,jsonb,text,text)
  to authenticated;
grant execute on function public.create_order_atomic_single_unit(bigint,uuid,text,text,text,text,text,text,text,text,jsonb,jsonb,jsonb,text,numeric,numeric,numeric,numeric,text,text,jsonb,text,text)
  to authenticated;

-- Certificates are private even when the shop's catalog images are public.
-- Migrate existing certificate bytes with the Storage API, keeping their object paths.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vendor_certificates','vendor_certificates', false, 10485760,
  array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
update storage.buckets set file_size_limit = 52428800, allowed_mime_types =
  array['image/jpeg','image/png','image/webp','image/heic','image/heif','image/avif','video/mp4','video/quicktime','video/webm']
where id = 'vendor_images';

-- Public image URLs continue to work without granting bucket enumeration.
drop policy if exists "Public read origin city images" on storage.objects;
drop policy if exists "Public read work density images" on storage.objects;
drop policy if exists "Public read work images" on storage.objects;
drop policy if exists "INSERT (public upload) jqy633_0" on storage.objects;
drop policy if exists "SELECT (public read) jqy633_0" on storage.objects;
drop policy if exists "Update jqy633_0" on storage.objects;

create function kapray_private.owns_media(bucket text, path text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select split_part(path,'/',1) = 'vendors'
    and split_part(path,'/',2) = (select kapray_private.selling_vendor_id())::text
    and path !~ '(^|/)[.]{0,2}(/|$)'
    and split_part(path,'/',4) <> ''
    and ((bucket = 'vendor_images' and split_part(path,'/',3) in
        ('profile','banner','products','shop-images','shop-videos'))
      or (bucket = 'vendor_certificates' and split_part(path,'/',3) = 'certificates'))
$$;
grant execute on function kapray_private.owns_media(text,text) to authenticated;
create policy read_own_media on storage.objects for select to authenticated
  using (kapray_private.owns_media(bucket_id, name));
create policy upload_own_media on storage.objects for insert to authenticated
  with check (kapray_private.owns_media(bucket_id, name));
create policy replace_own_media on storage.objects for update to authenticated
  using (bucket_id = 'vendor_images' and kapray_private.owns_media(bucket_id, name))
  with check (bucket_id = 'vendor_images' and kapray_private.owns_media(bucket_id, name));

notify pgrst, 'reload schema';
