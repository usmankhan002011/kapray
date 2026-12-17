import reducer, { resetAllFilters, setDressTypeIds, toggleFabricType } from "@/store/filtersSlice";
import { filterCount, matchesProduct, sortProducts, type ProductRow } from "@/utils/kapray/catalog";
import { createQueryMock, registerTableQuery, resetSupabaseMock } from "../../__tests__/supabaseClientMock";
import { loadCatalogPage } from "../catalog";

const all = reducer(undefined, resetAllFilters());
const names = { fabricTypeIds: { 3: "Cotton lawn" } };
const shirt: ProductRow = {
  id: 7, vendor_id: 2, title: "Mint set", product_code: "K-01", product_category: "stitched_ready",
  spec: { dressTypeIds: [1], fabricTypeIds: [3], colorShadeIds: ["green"] },
  price: { cost_pkr_total: 6200 }, inventory_qty: 5,
};
const fabric: ProductRow = { id: 8, product_category: "unstitched_plain",
  price: { cost_pkr_per_meter: 950 }, inventory_qty: 2 };

it("searches across codes, fabric names and colours", () => {
  expect(matchesProduct(shirt, all, names, "  LAWN k-01 green ")).toBe(true);
  expect(matchesProduct(shirt, all, names, "silk K-01")).toBe(false);
});

it("combines occasion, shade and inclusive budget with existing filters", () => {
  const choices = { ...all, tone: "Sage", occasion: "Everyday", maxCostPkr: 6200 } as const;
  expect(matchesProduct(shirt, choices, names, "")).toBe(true);
  expect(matchesProduct(shirt, { ...choices, maxCostPkr: 6199 }, names, "")).toBe(false);
  expect(matchesProduct(shirt, { ...choices, tone: "Ivory" }, names, "")).toBe(false);
  expect(matchesProduct(shirt, { ...choices, vendorIds: ["8"] }, names, "")).toBe(false);
  expect(filterCount(choices)).toBe(3);
});

it("finds festive pieces from product descriptions and separates unstitched fabric", () => {
  const party = { ...shirt, spec: { more_description: "Wedding collection" } };
  expect(matchesProduct(party, { ...all, occasion: "Festive" }, names, "festive")).toBe(true);
  expect(matchesProduct(party, { ...all, occasion: "Everyday" }, names, "")).toBe(false);
  expect(matchesProduct(fabric, { ...all, occasion: "Fabrics", maxCostPkr: 950 }, names, "")).toBe(true);
  expect(matchesProduct(shirt, { ...all, occasion: "Fabrics" }, names, "")).toBe(false);
});

it("preserves filters while selecting dress types and resets them together", () => {
  const state = reducer(reducer(all, toggleFabricType("3")), setDressTypeIds(["1", "2"]));
  expect(filterCount(state)).toBe(2);
  expect(matchesProduct(shirt, state, names, "")).toBe(true);
  expect(reducer(state, resetAllFilters())).toEqual(all);
});

it("hides empty variants and insufficient fabric but allows made-to-order pieces", () => {
  const sold = { ...shirt, spec: { variant_mode: "ready_variants", variants: [{ sizes: [{ size: "S", qty: 0 }] }] } };
  expect(matchesProduct(sold, null, names, "")).toBe(false);
  expect(matchesProduct({ ...sold, made_on_order: true }, all, names, "")).toBe(true);
  expect(matchesProduct({ ...fabric, product_category: "unstitched_dyeing_tailoring",
    spec: { size_length_m: { S: 2.5 } } }, all, names, "")).toBe(false);
});

it("sorts by current price and keeps missing prices last in both directions", () => {
  const sale = { id: 3, price: { mode: "stitched_total", sale: { active: true,
    sale_cost_pkr_total: 5000, previous_cost_pkr_total: 9000 } } };
  const rows = [shirt, { id: 4 }, fabric, sale];
  expect(sortProducts([...rows], "Price low to high").map(p => p.id)).toEqual([8, 3, 7, 4]);
  expect(sortProducts([...rows], "Price high to low").map(p => p.id)).toEqual([7, 3, 8, 4]);
});

it("restricts storefront and saved queries before pagination", async () => {
  resetSupabaseMock();
  const query = createQueryMock({ list: { data: [shirt], error: null } });
  registerTableQuery("products", query);
  const page = await loadCatalogPage(30, 30, { vendorIds: ["2"], savedIds: [7] });
  expect(query.in).toHaveBeenCalledWith("vendor_id", [2]);
  expect(query.in).toHaveBeenCalledWith("id", [7]);
  expect(query.range).toHaveBeenCalledWith(30, 59);
  expect(page.more).toBe(false);
});
