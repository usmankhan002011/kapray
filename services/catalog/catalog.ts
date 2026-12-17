import { getVendorMediaUrl } from "@/services/media/media";
import { appSupabase } from "@/services/supabase";
import type { Tables } from "@/supabase/supabase";

const PRODUCT_COLUMNS =
  "id, vendor_id, product_code, title, created_at, inventory_qty, made_on_order, product_category, spec, price, media";

export type PriceBandItem = Pick<
  Tables<"price_bands">,
  "id" | "name" | "min_pkr" | "max_pkr" | "sort_order"
>;

function getCommonLookupQueries() {
  return [
    appSupabase
      .from("fabric_types")
      .select("id, name")
      .order("sort_order", { ascending: true }),
    appSupabase
      .from("work_types")
      .select("id, name")
      .order("name", { ascending: true }),
    appSupabase
      .from("work_densities")
      .select("id, name")
      .order("name", { ascending: true }),
    appSupabase
      .from("origin_cities")
      .select("id, name")
      .order("name", { ascending: true }),
    appSupabase
      .from("wear_states")
      .select("id, name")
      .order("name", { ascending: true }),
  ] as const;
}

export { getVendorMediaUrl as getCatalogProductMediaUrl };

export function getCatalogPriceBuckets() {
  return appSupabase
    .from("price_buckets")
    .select("id, label, min_pkr, max_pkr, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
}

export async function getPriceBands(): Promise<PriceBandItem[]> {
  const { data, error } = await appSupabase
    .from("price_bands")
    .select("id,name,min_pkr,max_pkr,sort_order")
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export type CatalogScope = { vendorIds?: string[]; savedIds?: number[] };

export function getCatalogProductsPage(from: number, to: number, scope: CatalogScope = {}) {
  const query = appSupabase.from("products").select(PRODUCT_COLUMNS);
  if (scope.vendorIds?.length) query.in("vendor_id", scope.vendorIds.map(Number));
  if (scope.savedIds) query.in("id", scope.savedIds);
  return query.order("created_at", { ascending: false })
    .order("id", { ascending: false }).range(from, to);
}

export function getResultFilterLookupQueries() {
  return Promise.all(getCommonLookupQueries());
}

function catalogLookups() {
  return [
    appSupabase.from("dress_types").select("id, name").order("id", { ascending: true }),
    ...getCommonLookupQueries(),
  ] as const;
}

export function getInitialCatalogQueries(from: number, to: number, scope?: CatalogScope) {
  return Promise.all([getCatalogProductsPage(from, to, scope), ...catalogLookups()]);
}

const lookupFields = ["dressTypeIds", "fabricTypeIds", "workTypeIds", "workDensityIds", "originCityIds", "wearStateIds"];

function mapNames(lookups: { data: { id: number | string; name: string | null }[] | null }[]) {
  return Object.fromEntries(lookups.map(({ data }, index) => [
    lookupFields[index], Object.fromEntries((data ?? []).map(({ id, name }) => [id, name ?? ""])),
  ]));
}

export async function getFilterNames() {
  return mapNames(await Promise.all(catalogLookups()));
}

export async function loadCatalogPage(from: number, size: number, scope: CatalogScope) {
  const to = from + size - 1;
  const [products, ...lookups] = from === 0
    ? await getInitialCatalogQueries(from, to, scope)
    : [await getCatalogProductsPage(from, to, scope)] as const;
  if (products.error) throw products.error;
  const names = mapNames(lookups);
  return { rows: products.data ?? [], names, more: products.data?.length === size };
}
