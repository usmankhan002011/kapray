-- Run with psql -v ON_ERROR_STOP=1 on a disposable local database after migrations.
-- Identity sequences advance even on rollback. Never run these fixtures on a remote.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users(id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000003');
insert into public.vendor (id, name, shop_name, auth_user_id, owner_user_id, status)
  overriding system value values
  (-101, 'One','First','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','pending'),
  (-102, 'Two','Second','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','draft');
insert into public.products (id, vendor_id, title, price, inventory_qty,product_category,spec)
  overriding system value values
  (-201, -101, 'Visible','{"mode":"stitched_total","cost_pkr_total":100,"available_sizes":["M"]}', 5,'stitched_ready','{"delivery_policy":{"inland":{"mode":"free"}}}'),
  (-202, -102, 'Draft','{"mode":"stitched_total","cost_pkr_total":100,"available_sizes":["M"]}', 5,'stitched_ready','{"delivery_policy":{"inland":{"mode":"free"}}}');

set local role anon;
do $$
begin
  assert (select count(*) from public.products where id in (-201,-202)) = 1;
  assert not has_any_column_privilege(current_user, 'public.orders', 'select');
  assert not has_any_column_privilege(current_user, 'public.vendor', 'insert,update');
  assert not has_column_privilege(current_user, 'public.vendor', 'certificate_paths','select');
  assert not has_table_privilege(current_user, 'public.my_vendor', 'select');
  assert not exists (select 1 from pg_proc where pronamespace='public'::regnamespace
    and prokind = 'f' and has_function_privilege(current_user, oid, 'execute'));
  perform * from public.vendor_review_summary;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$
declare
  placed record;
begin
  assert not has_any_column_privilege(current_user, 'public.orders','insert');
  assert not has_column_privilege(current_user, 'public.orders','total_pkr','update');
  assert not has_column_privilege(current_user, 'public.vendor','auth_user_id','update');
  assert not has_column_privilege(current_user, 'public.vendor','email','select');
  assert not has_column_privilege(current_user, 'public.vendor_reviews','order_id','select');
  assert not has_table_privilege(current_user, 'public.storage_delete_queue', 'select,insert,update,delete');
  assert not exists (select from public.my_vendor);
  begin
    perform * from public.create_order_atomic_single_unit(-201,'00000000-0000-4000-8000-000000000002',
      'Buyer','000',null,'Street','City',null,'code','title','{"checkout_request_id":"aaaa0000-0000-4000-8000-000000000001"}','{}','{}','PKR',100,0,0,100,
      'standard','M','{}',null,null);
    raise exception 'Forged buyer accepted';
  exception when insufficient_privilege then null; end;

  select * into strict placed from public.create_order_atomic_single_unit(-201, auth.uid(),
    'Buyer','000',null,'Street','City',null,'code','title','{"checkout_request_id":"aaaa0000-0000-4000-8000-000000000001"}','{}','{}','PKR',100,0,0,100,
    'standard','M','{}',null,null);
  assert placed.ok;
  assert (select count(*) from public.orders where id = placed.order_id and title_snapshot = 'Visible') = 1;
  assert (select inventory_qty from public.products where id = -201) = 4;
  update public.orders set status='delivered' where id = placed.order_id;
  assert not found;
  begin
    insert into public.vendor_reviews(order_id,vendor_id,buyer_user_id,rating)
      values (placed.order_id,-101,auth.uid(),5);
    raise exception 'Undelivered order was reviewable';
  exception when insufficient_privilege then null; end;
end;
$$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$
begin
  assert not exists (select from public.orders where vendor_id = -101);
  assert not exists (select from public.my_vendor where id = -101);
  update public.vendor set name='Changed' where id = -101;
  assert not found;
  update public.products set title='Changed' where id = -201;
  assert not found;
  begin
    update public.vendor set status='approved' where id = -102;
    raise exception 'Self-approval was allowed';
  exception when insufficient_privilege then null; end;
  update public.vendor set status='pending' where id = -102;
  assert found;
  assert not kapray_private.owns_media('vendor_images','vendors/-101/banner/file.jpg');
  assert not kapray_private.owns_media('vendor_certificates','vendors/-101/certificates/file.jpg');
end;
$$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
begin
  assert (select count(*) from public.my_vendor where id = -101) = 1;
  assert kapray_private.owns_media('vendor_images','vendors/-101/products/code/image.jpg');
  assert kapray_private.owns_media('vendor_certificates','vendors/-101/certificates/file.jpg');
  assert not kapray_private.owns_media('vendor_images','vendors/-101/certificates/file.jpg');
  assert not kapray_private.owns_media('vendor_images','vendors/-101/products/../file.jpg');
  insert into public.products (vendor_id, title, price) values (-101,'New','{"mode":"stitched_total"}');
  update public.products set title='Changed' where id = -201;
  assert found;
  update public.orders set status='delivered' where vendor_id = -101;
  assert found;
end;
$$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}';
insert into public.vendor_reviews(order_id,vendor_id,buyer_user_id,rating)
  select id, vendor_id, auth.uid(), 5 from public.orders where vendor_id = -101;
do $$
begin
  assert (select count(*) from public.my_reviewed_orders) = 1;
end;
$$;
set local role anon;
do $$
begin
  assert (select review_count from public.vendor_review_summary where vendor_id = -101) = 1;
end;
$$;
rollback;

