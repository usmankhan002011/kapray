-- Disposable local database only. Order sequences advance even on rollback.
begin;
set local plpgsql.check_asserts = on;
insert into auth.users(id) values ('a0000000-0000-4000-8000-000000000001'),('a0000000-0000-4000-8000-000000000002');
insert into public.vendor (id,name,shop_name,auth_user_id,owner_user_id,status,exports_enabled,export_regions)
  overriding system value values (-301,'Test shop','Test shop','a0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000001','pending',true,'["UK"]');
insert into public.products(id,vendor_id,title,inventory_qty,made_on_order,product_category,price,spec)
  overriding system value values
  (-301,-301,'Ready dress',5,false,'stitched_ready',
   '{"mode":"stitched_total","cost_pkr_total":900,"sale":{"active":true,"previous_cost_pkr_total":1100},"variants":[{"id":"red","additional_price_pkr":100,"sizes":[{"size":"M","qty":1,"stock_qty":1},{"size":"XL","qty":2}]}]}',
   '{"weight_kg":1,"variant_mode":"ready_variants"}'),
  (-302,-301,'Simple',2,false,'stitched_ready',
   '{"mode":"stitched_total","cost_pkr_total":300,"simple_ready_inventory":[{"size":"S","qty":2}]}',
   '{"weight_kg":1,"package_cm":{"length":20,"width":20,"height":20}}'),
  (-303,-301,'Made',0,true,'stitched_ready',
   '{"mode":"stitched_total","cost_pkr_total":1200,"available_sizes":["All"],"made_order_variants":[{"id":"custom","additional_price_pkr":200}]}',
   '{"weight_kg":2,"delivery_policy":{"inland":{"mode":"free"}}}'),
  (-304,-301,'Cloth',3.25,false,'unstitched_plain',
   '{"mode":"unstitched_per_meter","cost_pkr_per_meter":200}', '{"weight_per_meter_kg":0.5}'),
  (-305,-301,'Dyed',20,false,'unstitched_dyeing',
   '{"mode":"unstitched_per_meter","cost_pkr_per_meter":300,"dyeing_cost_pkr":50}',
   '{"dyeing_enabled":true,"weight_per_meter_kg":0.5,"delivery_policy":{"inland":{"mode":"vendor_flat","amount_pkr":100}}}'),
  (-306,-301,'Tailored',20,false,'unstitched_dyeing_tailoring',
   '{"mode":"unstitched_per_meter","cost_pkr_per_meter":400,"tailoring_cost_pkr":300,"dyeing_cost_pkr":75}',
   '{"size_length_m":{"M":2,"L":3},"tailoring_enabled":true,"dyeing_enabled":true,"weight_kg":1,
     "tailoring_style_presets":[{"id":"design","extra_cost_pkr":50}],"delivery_policy":{"export_regions":{"UK":{"mode":"vendor_flat","amount_pkr":500}}}}');

create function pg_temp.buy(pid bigint, sub numeric, courier numeric, details jsonb default '{}',
  size text default 'M', design text default null, mode text default 'standard',
  dims jsonb default '{}', rid uuid default gen_random_uuid()) returns bigint
  language sql as $$
  select case when ok then order_id end from public.create_order_atomic_single_unit(
    pid, auth.uid(), 'Buyer','03000000000',null,'Street 10, Test','Test',null,'Changed','Changed',
    details || jsonb_build_object('checkout_request_id',rid),'{}','{}','PKR',sub,courier,0,
    sub+courier,mode,size,dims,design,size);
$$;

grant execute on function pg_temp.buy to authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$
declare
  rid uuid := gen_random_uuid();
  placed bigint;
  dye jsonb := '{"selected_fabric_length_m":2,"dyeing_selected":true,
    "dyeing_splits":[{"length_m":1.25,"dye_shade_id":"red"},{"length_m":0.75,"dye_shade_id":"blue"}]}';
  tailored jsonb := '{"selected_fabric_length_m":2,"tailoring_selected":true,"selected_tailoring_style_id":"design",
    "tailoring_style_extra_cost_pkr":1,"destination_type":"export","export_region":"UK","country":"United Kingdom"}';
begin
  assert not has_function_privilege('authenticated','kapray_private.checkout_number(text)','execute');
  assert pg_temp.buy(-301,1,330,design=>'red') is null, 'client price';
  assert pg_temp.buy(-301,1000,1,design=>'red') is null, 'client delivery';
  assert pg_temp.buy(-301,1000,330) is null, 'missing variant';
  assert pg_temp.buy(-301,1000,330,design=>'other') is null, 'unknown variant';
  assert pg_temp.buy(-301,1000,330,size=>'XS',design=>'red') is null, 'unknown size';
  assert (select inventory_qty=5 and price#>>'{variants,0,sizes,0,qty}'='1' from public.products where id=-301);
  placed := pg_temp.buy(-301,1000,330,'{"selected_variant_price_pkr":1}',design=>'red',rid=>rid);
  assert placed is not null, 'valid variant';
  assert pg_temp.buy(-301,1000,330,design=>'red',rid=>rid)=placed, 'retry';
  assert pg_temp.buy(-301,1000,330,design=>'red') is null, 'sold out';
  assert (select inventory_qty=2 and price#>>'{variants,0,sizes,0,stock_qty}'='0'
    and price#>>'{variants,0,sizes,1,qty}'='2' from public.products where id=-301);
  assert (select title_snapshot='Ready dress' and spec_snapshot->>'selected_variant_price_pkr'='1000'
    and price_snapshot->>'cost_pkr_total'='900' from public.orders where id=placed);
  assert pg_temp.buy(-302,300,480) is null, 'simple size';
  assert pg_temp.buy(-302,300,480,size=>'S') is not null, 'volumetric weight';
  assert (select inventory_qty=1 and price#>>'{simple_ready_inventory,0,qty}'='1' from public.products where id=-302);
  assert pg_temp.buy(-303,1200,0) is null, 'made design required';
  assert pg_temp.buy(-303,1400,0,design=>'custom') is not null;
  assert (select inventory_qty=0 from public.products where id=-303);
  assert pg_temp.buy(-304,800,1000,'{"selected_fabric_length_m":4}',null,null,'meter') is null, 'too much fabric';
  assert pg_temp.buy(-304,200,250,'{"selected_fabric_length_m":0.999}',null,null,'meter') is null;
  assert pg_temp.buy(-304,300,375,'{"selected_fabric_length_m":1.5}',null,null,'meter') is not null;
  assert (select inventory_qty=1.75 from public.products where id=-304);
  assert pg_temp.buy(-305,600,200,dye,null,null,'meter') is null, 'omitted dye charge';
  assert pg_temp.buy(-305,701,200,jsonb_set(dye,'{dyeing_splits,0,length_m}','0.5'),null,null,'meter') is null;
  assert pg_temp.buy(-305,701,200,dye,null,null,'meter') is not null, 'rounded dye splits';
  assert pg_temp.buy(-306,1150,1000,tailored || '{"export_region":"USA"}') is null, 'unsupported export';
  assert pg_temp.buy(-306,1150,1000,tailored || '{"selected_tailoring_style_id":"unknown"}') is null;
  assert pg_temp.buy(-306,400,330,'{"selected_fabric_length_m":1}') is null, 'understated cut';
  assert pg_temp.buy(-306,1101,1000,tailored) is null, 'style surcharge';
  assert pg_temp.buy(-306,1150,1000,tailored || '{"country":"Canada"}') is null, 'country mismatch';
  assert pg_temp.buy(-306,1150,1000,tailored) is not null, 'export style';
  assert pg_temp.buy(-306,900,330,'{"selected_fabric_length_m":2.25}',null,null,'exact','{"3":94}') is not null;
  assert pg_temp.buy(-306,800,330,'{"selected_fabric_length_m":2}',null,null,'exact','{"3":94}') is null;
  assert pg_temp.buy(-306,900,330,'{"selected_fabric_length_m":2.25,"measurement_unit":"in"}',null,null,'exact','{"3":37}') is not null, 'inches';
  assert pg_temp.buy(-306,952,330,'{"selected_fabric_length_m":2.38}',null,null,'exact','{"3":94,"12":168}') is not null, 'length allowance';
  assert pg_temp.buy(-304,200,4200,'{"selected_fabric_length_m":1,"destination_type":"export","export_region":"UK","country":"United Kingdom"}',null,null,'meter') is not null;
  assert (select count(*) from public.orders where vendor_id=-301)=10;
end
$$;
rollback;
