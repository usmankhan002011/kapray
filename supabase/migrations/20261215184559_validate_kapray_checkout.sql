-- The public RPC and its grants stay the same. The private function is the
-- sole writer and checks the current catalog while holding the product lock.
create unique index orders_buyer_checkout_request_idx
  on public.orders (buyer_auth_user_id, (spec_snapshot->>'checkout_request_id'))
  where spec_snapshot ? 'checkout_request_id';

create function kapray_private.checkout_number(val text) returns numeric
language sql immutable strict set search_path = '' as $$
  select case when btrim(val) ~ '^[0-9]{1,12}([.][0-9]{1,8})?$' then val::numeric end
$$;

-- Mirror the measurement chart and nearest-size rule in exact-measurements.tsx.
create function kapray_private.custom_cut(guide jsonb, measurements jsonb, unit text)
returns table(size_label text, metres numeric)
language sql immutable set search_path = '' as $$
  with chart(label, position, dims) as (values
    ('XS',0, array[84,68,92,35.5,33.5,31.5,39,144,37,43,21]::numeric[]),
    ('S',1, array[89,73,97,36.5,34.5,32.5,40,146,38,44,22]::numeric[]),
    ('M',2, array[94,78,102,37.5,35.5,33.5,41,148,39,45,23]::numeric[]),
    ('L',3, array[100,84,108,38.5,36.5,34.5,42,150,40,46,24]::numeric[]),
    ('XL',4, array[106,90,114,39.5,37.5,35.5,43,152,41,47,25]::numeric[]),
    ('XXL',5, array[112,96,120,40.5,38.5,36.5,44,154,42,48,26]::numeric[]),
    ('XXXL',6, array[118,102,126,41.5,39.5,37.5,45,156,43,49,27]::numeric[])
  ), inputs as (
    select pos, kapray_private.checkout_number(measurements->>key)
      * case unit when 'in' then 2.54 when 'cm' then 1 end as cm, weight
    from (values (1,'3',4.6),(2,'5',4),(3,'6',4),(4,'13',2.4),(5,'15',2),(6,'2',1.8),
                 (7,'11',0.22),(8,'12',0.65),(9,'14',0.22),(10,'16',0.16),(11,'17',0.1))
      as readings(pos,key,weight)
  )
  select label, kapray_private.checkout_number(guide->>label) + 0.25 +
    round(coalesce(sum(greatest(cm-dims[pos],0)*weight) filter (where pos>6),0)/100,2)
  from chart cross join inputs
  where kapray_private.checkout_number(guide->>label)>0 and cm>0
  group by label,position
  having count(*) filter (where pos<=6)>0
  order by sum(abs(cm-dims[pos])*weight) filter (where pos<=6),position
  limit 1
$$;

-- Courier tiers from data/kapray/courierSlabs.ts. Unknown destinations and
-- missing weight produce no quote. Only an explicit free policy costs zero.
create function kapray_private.courier_charge(spec jsonb, price jsonb, region text, metres numeric)
returns numeric language plpgsql immutable set search_path = '' as $$
declare
  policy jsonb := spec->'delivery_policy';
  rule jsonb := case when region='PK' then policy->'inland' else policy->'export_regions'->region end;
  flat numeric := round(kapray_private.checkout_number(rule->>'amount_pkr'));
  per_m numeric := coalesce(nullif(kapray_private.checkout_number(spec->>'weight_per_meter_kg'),0),
                           kapray_private.checkout_number(price->>'weight_per_meter_kg'));
  kg numeric := coalesce(nullif(kapray_private.checkout_number(spec->>'weight_kg'),0),
    nullif(kapray_private.checkout_number(spec->>'shipping_weight_kg'),0),kapray_private.checkout_number(price->>'weight_kg'));
  factor numeric := 1;
  limits numeric[];
  amounts numeric[];
  extra numeric;
  n integer;
begin
  select tiers, rates, overage into limits, amounts, extra from (values
    ('PK', array[0.5,1,2,3,5,10]::numeric[], array[250,330,480,650,950,1700]::numeric[], 150),
    ('UK', array[0.5,1,2,3,5,10,15,20,25,30]::numeric[], array[4200,6200,9800,13200,19800,41900,62800,83600,104000,124500]::numeric[], 4100),
    ('USA', array[0.5,1,2,3,5,10,15,20,25,30]::numeric[], array[4500,6600,10400,13900,20900,57500,86300,115500,144000,172500]::numeric[], 5700),
    ('EUROPE', array[0.5,1,2,3,5,10,15,20,25,30]::numeric[], array[4300,6350,9950,13400,20100,43800,65700,87500,108800,130500]::numeric[], 4350),
    ('CANADA', array[0.5,1,2,3,5,10,15,20,25,30]::numeric[], array[4550,6700,10600,14100,21200,58200,87300,116800,145500,174500]::numeric[], 5800),
    ('KSA', array[0.5,1,2,3,5,10,15,20,25,30]::numeric[], array[3200,4700,7400,9950,14900,27400,39400,51400,63100,74800]::numeric[], 2350),
    ('UAE', array[0.5,1,2,3,5,10,15,20,25,30]::numeric[], array[3000,4450,7050,9500,14300,25800,37100,48400,59400,70400]::numeric[], 2200),
    ('AUSTRALIA', array[0.5,1,2,3,5,10,15,20,25,30]::numeric[], array[4700,6900,10900,14600,21900,50500,75600,101000,125800,150800]::numeric[], 5000)
  ) as schedule(destination,tiers,rates,overage) where destination=region;
  if not found then return null; end if;
  if region='PK' and rule->>'mode'='free' then return 0; end if;
  if rule->>'mode'='vendor_flat' and flat>0 then return round(flat*coalesce(metres,1)); end if;
  if metres is not null and per_m>0 then
    kg := per_m;
    factor := metres;
  end if;
  if coalesce(kg,0)<=0 then return null; end if;
  if metres is null then
    kg := greatest(kg, kapray_private.checkout_number(spec#>>'{package_cm,length}')
      * kapray_private.checkout_number(spec#>>'{package_cm,width}')
      * kapray_private.checkout_number(spec#>>'{package_cm,height}')/5000);
  end if;
  kg := ceil(kg*2)/2;
  n := cardinality(limits);
  for i in 1..n loop
    if kg<=limits[i] then return round(amounts[i]*factor); end if;
  end loop;
  return round((amounts[n]+ceil(kg-limits[n])*extra)*factor);
end
$$;

revoke execute on function kapray_private.checkout_number(text),
  kapray_private.custom_cut(jsonb,jsonb,text), kapray_private.courier_charge(jsonb,jsonb,text,numeric)
  from public, anon, authenticated;

create or replace function kapray_private.place_order(
  p_product_id bigint, p_buyer_auth_user_id uuid, p_buyer_name text,
  p_buyer_mobile text, p_buyer_email text, p_delivery_address text,
  p_city text, p_notes text, p_product_code_snapshot text,
  p_title_snapshot text, p_spec_snapshot jsonb, p_price_snapshot jsonb,
  p_media_snapshot jsonb, p_currency text, p_subtotal_pkr numeric,
  p_delivery_pkr numeric, p_discount_pkr numeric, p_total_pkr numeric,
  p_size_mode text, p_selected_size text, p_exact_measurements jsonb,
  p_selected_variant_id text, p_selected_variant_size text
)
 RETURNS TABLE(ok boolean, order_id bigint, message text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  buyer uuid := auth.uid();
  item public.products;
  shop public.vendor;
  request_id text := p_spec_snapshot->>'checkout_request_id';
  existing bigint;
  booked bigint;
  size_value text := nullif(btrim(coalesce(nullif(p_selected_variant_size,''),p_selected_size)), '');
  variant_id text := nullif(btrim(p_selected_variant_id),'');
  variant jsonb;
  variant_key text;
  variant_idx int;
  options jsonb;
  stock_path text[];
  stock_row jsonb;
  stock_idx int;
  remaining numeric;
  units numeric;
  alias text;
  next_price jsonb;
  amount numeric;
  surcharge numeric;
  metres numeric;
  metre_weight numeric;
  expected_m numeric;
  cut_size text;
  destination text := coalesce(p_spec_snapshot->>'destination_type','inland');
  region text := case when destination='inland' then 'PK' else p_spec_snapshot->>'export_region' end;
  shipping numeric;
  dye numeric := 0;
  dye_rate numeric;
  split jsonb;
  split_m numeric;
  total_m numeric := 0;
  splits jsonb := '[]';
  tailoring numeric := 0;
  style jsonb;
  style_id text := nullif(p_spec_snapshot->>'selected_tailoring_style_id','');
  style_extra numeric := 0;
  choice jsonb;
  snapshot jsonb;
begin
  if buyer is null or buyer is distinct from p_buyer_auth_user_id
     or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    raise insufficient_privilege using message='Sign in with your own buyer account';
  end if;
  if jsonb_typeof(p_spec_snapshot) is distinct from 'object'
    or request_id is null or request_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or coalesce(btrim(p_buyer_name),'')='' or coalesce(btrim(p_buyer_mobile),'')=''
    or coalesce(btrim(p_delivery_address),'')='' or coalesce(btrim(p_city),'')=''
    or p_size_mode is null or p_size_mode not in ('exact','meter','standard')
    or (p_size_mode='exact' and (jsonb_typeof(p_exact_measurements) is distinct from 'object'
      or p_exact_measurements='{}')) then
    return query select false,null::bigint,'Check your order details or restart checkout.'::text; return;
  end if;
  select * into item from public.products where id=p_product_id for update;
  select * into shop from public.vendor where id=item.vendor_id and status in ('pending','active','approved')
    and auth_user_id<>buyer for share;
  if not found then
    return query select false,null::bigint,'Product unavailable'::text; return;
  end if;
  select id into existing from public.orders where buyer_auth_user_id=buyer
    and spec_snapshot ? 'checkout_request_id' and spec_snapshot->>'checkout_request_id'=request_id
    and product_id=item.id;
  if found then
    return query select true,existing,'Order already placed'::text; return;
  end if;
  if (destination='export' and case region
        when 'UK' then p_spec_snapshot->>'country' is distinct from 'United Kingdom'
        when 'USA' then p_spec_snapshot->>'country' is distinct from 'United States'
        when 'UAE' then p_spec_snapshot->>'country' is distinct from 'United Arab Emirates'
        when 'KSA' then p_spec_snapshot->>'country' is distinct from 'Saudi Arabia'
        when 'CANADA' then p_spec_snapshot->>'country' is distinct from 'Canada'
        when 'AUSTRALIA' then p_spec_snapshot->>'country' is distinct from 'Australia'
        when 'EUROPE' then lower(btrim(p_spec_snapshot->>'country')) in
          ('united kingdom','united states','united arab emirates','saudi arabia','canada','australia','pakistan')
        else true end)
    or destination not in ('inland','export') or (destination='export' and (
    shop.exports_enabled is not true or region is null or region='PK'
    or not coalesce(to_jsonb(shop.export_regions) ? region,false)
    or coalesce(btrim(p_spec_snapshot->>'country'),'') in ('','Pakistan')
    )) then
    return query select false,null::bigint,'Shipping unavailable for this destination.'::text; return;
  end if;
  next_price := item.price;
  snapshot := coalesce(item.spec,'{}') || jsonb_build_object(
    'product_category',item.product_category, 'made_on_order',item.made_on_order,
    'checkout_request_id',request_id, 'destination_type',destination,
    'export_region',case when destination='export' then region else '' end,
    'country',case when destination='export' then p_spec_snapshot->>'country' else 'Pakistan' end,
    'postal_code',p_spec_snapshot->>'postal_code',
    'measurement_unit',coalesce(p_spec_snapshot->>'measurement_unit','cm'),
    'custom_dimensions',p_spec_snapshot->'custom_dimensions',
    'tailoring_enabled',false,'tailoring_selected',false,'dyeing_selected',false,
    'tailoring_cost_pkr',0,'dyeing_cost_pkr',0);

  if (p_spec_snapshot->>'tailoring_selected'='true' and item.product_category<>'unstitched_dyeing_tailoring')
    or (p_spec_snapshot->>'dyeing_selected'='true' and item.product_category not in ('unstitched_dyeing','unstitched_dyeing_tailoring'))
    or (p_size_mode='exact' and exists (
      select 1 from jsonb_each_text(p_exact_measurements) d
      where d.key !~ '^([1-9]|1[0-7])$' or coalesce(kapray_private.checkout_number(d.value),0)<=0
    )) then
    return query select false,null::bigint,'Invalid service or measurement selection.'::text; return;
  end if;
  if item.product_category='stitched_ready' then
    if p_size_mode='meter' or (not item.made_on_order and p_size_mode<>'standard')
       or (p_size_mode='standard' and (size_value is null or
           lower(size_value) is distinct from lower(btrim(p_selected_size)))) then
      return query select false,null::bigint,'Choose an available size.'::text; return;
    end if;
    amount := kapray_private.checkout_number(item.price->>'cost_pkr_total');
    variant_key := case when item.made_on_order then 'made_order_variants' else 'variants' end;
    options := item.price->variant_key;
    if jsonb_typeof(options)='array' and jsonb_array_length(options)>0 then
      select v,ord-1 into variant,variant_idx
        from jsonb_array_elements(options) with ordinality as rows(v,ord)
        where coalesce(v->>'id',v->>'variant_id',v->>'variantId')=variant_id;
      if not found then
        return query select false,null::bigint,'Choose an available design.'::text; return;
      end if;
      surcharge := coalesce(kapray_private.checkout_number(variant->>'additional_price_pkr'),0);
      amount := amount + surcharge;
      snapshot := snapshot || jsonb_build_object(
        'selected_variant_id',variant_id, 'selected_variant_price_pkr',amount,
        'selected_variant_title',coalesce(variant->>'display_name',variant->>'title',variant->>'name'),
        'selected_variant_image_path',variant#>>'{image_paths,0}',
        'selected_variant_color',coalesce(variant->>'color',variant->>'color_name'),
        'selected_variant_mode',variant_key, 'selected_variant_made_on_order',item.made_on_order);
      stock_path := array[variant_key,variant_idx::text,'sizes'];
    elsif variant_id is not null or item.spec->>'variant_mode' in ('ready_variants','made_order_variants') then
      return query select false,null::bigint,'Design is unavailable.'::text; return;
    elsif not item.made_on_order and jsonb_typeof(item.price->'simple_ready_inventory')='array'
          and jsonb_array_length(item.price->'simple_ready_inventory')>0 then
      stock_path := array['simple_ready_inventory'];
      snapshot := snapshot || jsonb_build_object('selected_variant_mode','simple_ready','selected_variant_price_pkr',amount);
    end if;

    if not item.made_on_order and stock_path is not null then
      select row_data,ord-1 into stock_row,stock_idx
        from jsonb_array_elements(next_price#>stock_path) with ordinality as rows(row_data,ord)
        where lower(btrim(row_data->>'size'))=lower(size_value);
      units := kapray_private.checkout_number(coalesce(stock_row->>'qty',stock_row->>'stock_qty',
        stock_row->>'stockQty',stock_row->>'stock',stock_row->>'quantity'));
      if coalesce(units,0)<1 or trunc(units)<>units then
        return query select false,null::bigint,'Selected size is out of stock.'::text; return;
      end if;
      foreach alias in array array['qty','stock_qty','stockQty','stock','quantity'] loop
        if alias='qty' or stock_row ? alias then
          stock_row := jsonb_set(stock_row,array[alias],to_jsonb(units-1));
        end if;
      end loop;
      next_price := jsonb_set(next_price,stock_path || stock_idx::text,stock_row);
      -- Older checkouts reduced individual sizes without reducing the total.
      -- A sale can only lower the recorded total, never revive missing stock.
      select sum(kapray_private.checkout_number(coalesce(s->>'qty',s->>'stock_qty',
        s->>'stockQty',s->>'stock',s->>'quantity'))) into remaining
      from jsonb_array_elements(case when variant is null
        then jsonb_build_array(jsonb_build_object('sizes',next_price->'simple_ready_inventory'))
        else next_price->variant_key end) v
      cross join lateral jsonb_array_elements(v->'sizes') s;
    elsif p_size_mode='standard' and not coalesce(item.price->'available_sizes' ? size_value
       or (item.made_on_order and item.price->'available_sizes' ? 'All'
           and size_value in ('XS','S','M','L','XL','XXL','XXXL','All')),false) then
      return query select false,null::bigint,'Size unavailable.'::text; return;
    end if;
    snapshot := snapshot || jsonb_build_object('selected_variant_size',size_value);
  elsif item.product_category in ('unstitched_plain','unstitched_dyeing','unstitched_dyeing_tailoring') then
    metres := kapray_private.checkout_number(p_spec_snapshot->>'selected_fabric_length_m');
    metre_weight := coalesce(kapray_private.checkout_number(item.spec->>'weight_per_meter_kg'),
      kapray_private.checkout_number(item.price->>'weight_per_meter_kg'),0);
    if coalesce(metres,0)<=0 or round(metres,2)<>metres or variant_id is not null
      or (p_size_mode='meter' and item.product_category='unstitched_dyeing_tailoring')
      or (p_size_mode<>'meter' and item.product_category<>'unstitched_dyeing_tailoring') then
      return query select false,null::bigint,'Invalid fabric selection.'::text; return;
    end if;
    if p_size_mode='meter' then
      if metres>coalesce(kapray_private.checkout_number(item.spec#>>'{delivery_policy,meter_shipping,max_checkout_m}'),20)
        or round(metres*metre_weight,2)>coalesce(kapray_private.checkout_number(item.spec#>>'{delivery_policy,meter_shipping,max_checkout_weight_kg}'),20) then
        return query select false,null::bigint,'Fabric order exceeds shipping limits.'::text; return;
      end if;
    else
      if p_size_mode='standard' then
        cut_size := p_selected_size;
        expected_m := kapray_private.checkout_number(item.spec->'size_length_m'->>cut_size);
      else
        select c.size_label,c.metres into cut_size,expected_m from kapray_private.custom_cut(
          item.spec->'size_length_m',p_exact_measurements,snapshot->>'measurement_unit') c;
      end if;
      if metres is distinct from expected_m then
        return query select false,null::bigint,'Fabric length does not match the selected size.'::text; return;
      end if;
    end if;
    amount := round(metres*kapray_private.checkout_number(item.price->>'cost_pkr_per_meter'));
    snapshot := snapshot || jsonb_build_object('selected_fabric_length_m',metres,
      'selected_unstitched_size',cut_size, 'fabric_cost_pkr',amount,'delivery_charge_basis','per_meter');
    if p_spec_snapshot->>'dyeing_selected'='true' then
      dye_rate := kapray_private.checkout_number(coalesce(item.price->>'dyeing_cost_pkr',item.spec->>'dyeing_cost_pkr'));
      if item.product_category='unstitched_plain' or item.spec->>'dyeing_enabled' is distinct from 'true'
         or coalesce(dye_rate,0)<=0 then
        return query select false,null::bigint,'Dyeing unavailable.'::text; return;
      end if;
      if item.product_category='unstitched_dyeing' then
        for split in select value from jsonb_array_elements(p_spec_snapshot->'dyeing_splits') loop
          split_m := kapray_private.checkout_number(split->>'length_m');
          if coalesce(split_m,0)<=0 or round(split_m,2)<>split_m or
             nullif(coalesce(nullif(split->>'dye_shade_id',''),split->>'dye_hex'),'') is null then
            return query select false,null::bigint,'Invalid dye selection.'::text; return;
          end if;
          total_m := total_m + split_m;
          dye := dye+round(split_m*dye_rate);
          splits := splits || jsonb_build_array(jsonb_build_object(
            'length_m',split_m,'dyeing_cost_pkr',round(split_m*dye_rate),
            'dye_shade_id',split->>'dye_shade_id','dye_hex',split->>'dye_hex','dye_label',split->>'dye_label'));
        end loop;
        if total_m<>metres then
          return query select false,null::bigint,'Dye lengths must match the fabric order.'::text; return;
        end if;
        snapshot := snapshot || jsonb_build_object('dyeing_splits',splits,'dyeing_split_total_m',total_m);
      else
        dye := dye_rate;
      end if;
      snapshot := snapshot || jsonb_build_object('dyeing_selected',true,'dyeing_cost_total_pkr',dye,
        'dyeing_cost_pkr',dye,'dye_shade_id',p_spec_snapshot->>'dye_shade_id',
        'dye_hex',p_spec_snapshot->>'dye_hex','dye_label',p_spec_snapshot->>'dye_label');
    end if;
    if p_spec_snapshot->>'tailoring_selected'='true' then
      tailoring := kapray_private.checkout_number(coalesce(item.price->>'tailoring_cost_pkr',item.spec->>'tailoring_cost_pkr'));
      if item.product_category<>'unstitched_dyeing_tailoring' or item.spec->>'tailoring_enabled' is distinct from 'true'
          or coalesce(tailoring,0)<=0 then
        return query select false,null::bigint,'Tailoring unavailable.'::text; return;
      end if;
      if style_id is not null or jsonb_array_length(item.spec->'tailoring_style_presets')>0 then
        select value into style from jsonb_array_elements(item.spec->'tailoring_style_presets') where value->>'id'=style_id;
        if not found then
          return query select false,null::bigint,'Choose an available tailoring style.'::text; return;
        end if;
        style_extra := coalesce(kapray_private.checkout_number(style->>'extra_cost_pkr'),0);
      end if;
      choice := jsonb_build_object('selected_neck_variation',p_spec_snapshot->>'selected_neck_variation',
        'selected_sleeve_variation',p_spec_snapshot->>'selected_sleeve_variation',
        'selected_trouser_variation',p_spec_snapshot->>'selected_trouser_variation',
        'custom_tailoring_note',p_spec_snapshot->>'custom_tailoring_note');
      snapshot := snapshot || choice || jsonb_build_object('tailoring_selected',true,
        'tailoring_enabled',true,'tailoring_cost_pkr',tailoring,'selected_tailoring_style_id',style_id,
        'selected_tailoring_style_image',coalesce(style#>>'{image_paths,0}',style->>'image_path'),
        'selected_tailoring_style_title',style->>'title','tailoring_style_extra_cost_pkr',style_extra,
        'selected_tailoring_style_snapshot',style || choice);
    end if;
  else
    return query select false,null::bigint,'Unsupported product category.'::text; return;
  end if;

  shipping := kapray_private.courier_charge(item.spec,item.price,region,metres);
  amount := round(amount+dye+tailoring+style_extra);
  if p_currency is distinct from 'PKR' or coalesce(item.price->>'currency','PKR')<>'PKR'
    or coalesce(amount,0)<=0 or shipping is null or p_discount_pkr is distinct from 0
    or p_delivery_pkr is distinct from shipping or p_subtotal_pkr is distinct from amount
    or p_total_pkr is distinct from amount+shipping then
    return query select false,null::bigint,'Price or shipping changed. Review your order again.'::text; return;
  end if;
  snapshot := snapshot || jsonb_build_object('delivery_amount_pkr',shipping);
  if not item.made_on_order then
    if coalesce(item.inventory_qty,0)<coalesce(metres,1) then
      return query select false,null::bigint,'Out of stock'::text; return;
    end if;
    remaining := least(item.inventory_qty-coalesce(metres,1),remaining);
    update public.products set inventory_qty=remaining, price=next_price,
      spec=case when metres is not null and spec ? 'inventory_length_m'
        then jsonb_set(spec,'{inventory_length_m}',to_jsonb(remaining)) else spec end
      where id=item.id;
  end if;
  insert into public.orders(vendor_id,buyer_auth_user_id,buyer_name,buyer_mobile,buyer_email,
    delivery_address,city,notes,product_id,product_code_snapshot,title_snapshot,spec_snapshot,
    price_snapshot,media_snapshot,currency,subtotal_pkr,delivery_pkr,discount_pkr,total_pkr,
    size_mode,selected_size,exact_measurements,status)
  values(item.vendor_id,buyer,p_buyer_name,p_buyer_mobile,p_buyer_email,p_delivery_address,
    p_city,p_notes,item.id,item.product_code,item.title,snapshot,item.price,item.media,
    'PKR',amount,shipping,0,amount+shipping,p_size_mode,
    case when p_size_mode='standard' then p_selected_size end,
    case when p_size_mode='exact' then p_exact_measurements else '{}'::jsonb end,'placed')
  returning id into booked;
  return query select true,booked,'Order created'::text;
end;
$function$;
