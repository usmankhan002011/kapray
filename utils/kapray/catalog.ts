import { getActiveProductSale, getProductSaleKeys, formatPkr } from "./productSale";
import type { FiltersState } from "@/store/filtersSlice";

const FABRIC_STOCK_EPSILON_M = 0.05;
const UNSTITCHED_SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];

export type ProductCategory =
  | "unstitched_plain"
  | "unstitched_dyeing"
  | "unstitched_dyeing_tailoring"
  | "stitched_ready";

export type ProductRow = {
  id: number;
  vendor_id?: number | null;
  product_code?: string | null;
  title?: string | null;
  created_at?: string | null;
  inventory_qty?: number | null;
  made_on_order?: boolean;
  product_category?: ProductCategory | null;
  spec?: any;
  price?: any;
  media?: any;
};

type VariantInventorySummary = {
  totalQty: number;
  availableSizes: number;
  hasStock: boolean;
};

function normalizeIds(arr: any): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.map((x) => String(x ?? "").trim()).filter((x) => x.length > 0);
}

// empty selection => ANY (pass)
function anyOverlap(selected: string[], productIds: any): boolean {
  if (!selected.length) return true;
  const p = normalizeIds(productIds);
  if (!p.length) return false;
  const set = new Set(p);
  return selected.some((s) => set.has(String(s)));
}

function selectedWorkSubTypeEntries(map: any) {
  if (!map || typeof map !== "object") return [];

  const out: { parentCode: string; codes: string[] }[] = [];
  for (const [rawParentCode, rawCodes] of Object.entries(map)) {
    const parentCode = String(rawParentCode ?? "").trim().toLowerCase();
    const codes = normalizeIds(rawCodes);
    if (parentCode && codes.length) out.push({ parentCode, codes });
  }
  return out;
}

function workSubTypesMatch(selectedMap: any, productMap: any) {
  const selected = selectedWorkSubTypeEntries(selectedMap);
  if (!selected.length) return true;
  if (!productMap || typeof productMap !== "object") return false;

  for (const row of selected) {
    const productCodes = normalizeIds((productMap as any)?.[row.parentCode]);
    if (!productCodes.length) continue;

    const productSet = new Set(productCodes);
    if (row.codes.some((code) => productSet.has(code))) return true;
  }

  return false;
}

export function firstImagePath(media: any): string | null {
  try {
    const p = media?.images?.[0];
    if (!p) return null;
    const s = String(p).trim();
    return s.length ? s : null;
  } catch {
    return null;
  }
}

export function positiveNumber(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function formatStockQty(n: number) {
  if (!Number.isFinite(n) || n <= 0) return "0";
  return String(Math.round(n * 100) / 100)
    .replace(/(\.\d*?)0+$/, "$1")
    .replace(/\.$/, "");
}

function getSmallestMappedFabricLengthM(product: ProductRow) {
  const sizeMap = (product?.spec?.size_length_m ?? {}) as Record<
    string,
    unknown
  >;
  const lengths = UNSTITCHED_SIZE_ORDER.map((size) =>
    positiveNumber(sizeMap?.[size]),
  ).filter((n) => n > 0);

  return lengths.length ? Math.min(...lengths) : 0;
}

export function hasEnoughFabricForSmallestSize(product: ProductRow) {
  const availableM = positiveNumber(product?.inventory_qty);
  const smallestM = getSmallestMappedFabricLengthM(product);
  if (smallestM <= 0) return availableM > 0;
  return availableM + FABRIC_STOCK_EPSILON_M >= smallestM;
}

function getRawReadyVariants(product: any): any[] {
  const price = product?.price ?? {};
  const spec = product?.spec ?? {};
  const inventory = product?.inventory ?? {};

  const raw =
    product?.variants ??
    price?.variants ??
    price?.ready_variants ??
    price?.readyVariants ??
    price?.stitched_variants ??
    price?.stitchedVariants ??
    spec?.variants ??
    spec?.ready_variants ??
    spec?.readyVariants ??
    spec?.stitched_variants ??
    spec?.stitchedVariants ??
    inventory?.variants ??
    inventory?.ready_variants ??
    inventory?.stitched_variants ??
    [];

  return Array.isArray(raw) ? raw : [];
}

function getVariantInventorySummary(product: any): VariantInventorySummary {
  const variants = getRawReadyVariants(product);
  let totalQty = 0;
  const availableSizeSet = new Set<string>();

  for (const variant of variants) {
    const sizes = Array.isArray(variant?.sizes) ? variant.sizes : [];

    for (const row of sizes) {
      const size = String(
        row?.size ?? row?.label ?? row?.name ?? row?.value ?? "",
      )
        .trim()
        .toUpperCase();

      const qty = Number(
        row?.qty ??
          row?.stock_qty ??
          row?.stockQty ??
          row?.stock ??
          row?.quantity ??
          0,
      );

      if (qty > 0) {
        totalQty += qty;
        if (size) availableSizeSet.add(size);
      }
    }
  }

  const availableSizes = availableSizeSet.size;

  return {
    totalQty,
    availableSizes,
    hasStock: totalQty > 0,
  };
}

function getRawSimpleReadyInventory(product: any): any[] {
  const price = product?.price ?? {};
  const spec = product?.spec ?? {};
  const inventory = product?.inventory ?? {};

  const raw =
    price?.simple_ready_inventory ??
    price?.simpleReadyInventory ??
    spec?.simple_ready_inventory ??
    spec?.simpleReadyInventory ??
    inventory?.simple_ready_inventory ??
    inventory?.simpleReadyInventory ??
    [];

  return Array.isArray(raw) ? raw : [];
}

function getSimpleReadyInventorySummary(
  product: ProductRow,
): VariantInventorySummary {
  const rows = getRawSimpleReadyInventory(product);
  let totalQty = 0;
  const availableSizeSet = new Set<string>();

  for (const row of rows) {
    const size = String(row?.size ?? row?.label ?? row?.name ?? "")
      .trim()
      .toUpperCase();
    const qty = positiveNumber(
      row?.qty ?? row?.stock_qty ?? row?.stock ?? row?.quantity ?? 0,
    );

    if (qty <= 0) continue;
    totalQty += qty;
    if (size) availableSizeSet.add(size);
  }

  if (totalQty <= 0) {
    totalQty = positiveNumber(product?.inventory_qty);
  }

  if (!availableSizeSet.size && totalQty > 0) {
    for (const item of normalizeIds(product?.price?.available_sizes)) {
      availableSizeSet.add(item.toUpperCase());
    }
  }

  return {
    totalQty,
    availableSizes: availableSizeSet.size,
    hasStock: totalQty > 0,
  };
}

function getStitchedInventorySummary(
  product: ProductRow,
): VariantInventorySummary {
  const mode = String(product?.spec?.variant_mode ?? "").trim();
  const variantSummary = getVariantInventorySummary(product);

  if (mode === "ready_variants") return variantSummary;
  if (mode === "simple_ready") return getSimpleReadyInventorySummary(product);
  if (variantSummary.hasStock) return variantSummary;

  return getSimpleReadyInventorySummary(product);
}

function isProductCategory(v: unknown): v is ProductCategory {
  return (
    v === "unstitched_plain" ||
    v === "unstitched_dyeing" ||
    v === "unstitched_dyeing_tailoring" ||
    v === "stitched_ready"
  );
}

export function getProductCategory(product: ProductRow): ProductCategory | null {
  const fromSpec = String(product?.spec?.product_category ?? "").trim();
  const fromDb = String(product?.product_category ?? "").trim();
  const exactCategories = [fromSpec, fromDb].filter(isProductCategory);
  const spec = product?.spec ?? {};
  const price = product?.price ?? {};
  const priceMode = String(price?.mode ?? "").trim();
  const isUnstitched =
    exactCategories.some((category) => isUnstitchedCategory(category)) ||
    fromDb === "unstitched" ||
    priceMode.includes("unstitched");

  if (isUnstitched) {
    if (
      exactCategories.includes("unstitched_dyeing_tailoring") ||
      isTruthyFlag(spec?.tailoring_enabled) ||
      isTruthyFlag(spec?.tailoring_selected)
    ) {
      return "unstitched_dyeing_tailoring";
    }

    if (
      exactCategories.includes("unstitched_dyeing") ||
      isTruthyFlag(spec?.dyeing_enabled) ||
      isTruthyFlag(spec?.dyeing_selected) ||
      positiveNumber(price?.dyeing_cost_pkr) > 0 ||
      positiveNumber(spec?.dyeing_cost_pkr) > 0
    ) {
      return "unstitched_dyeing";
    }

    return "unstitched_plain";
  }

  if (exactCategories.includes("stitched_ready")) return "stitched_ready";

  if (priceMode === "stitched_total" || priceMode === "stitched_ready") return "stitched_ready";

  return null;
}

function isStitchedReadyProduct(product: ProductRow) {
  return getProductCategory(product) === "stitched_ready";
}

function isUnstitchedCategory(category: ProductCategory | null) {
  return (
    category === "unstitched_plain" ||
    category === "unstitched_dyeing" ||
    category === "unstitched_dyeing_tailoring"
  );
}

function isTruthyFlag(v: unknown) {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return s === "true" || s === "1" || s === "yes" || s === "y" || s === "on";
  }
  return false;
}

export function isMadeOnOrderProduct(product: ProductRow) {
  return (
    isTruthyFlag(product?.made_on_order) ||
    isTruthyFlag(product?.spec?.made_on_order)
  );
}

function isUnstitchedProduct(product: ProductRow) {
  const category = getProductCategory(product);
  if (isUnstitchedCategory(category)) return true;

  const rawCategory = String(product?.product_category ?? "").trim();
  if (rawCategory === "unstitched") return true;

  const priceMode = String(product?.price?.mode ?? "").trim();
  return priceMode.includes("unstitched");
}

function productHasBuyerVisibleStock(product: ProductRow) {
  if (isMadeOnOrderProduct(product)) return true;

  if (isStitchedReadyProduct(product)) {
    return getStitchedInventorySummary(product).hasStock;
  }

  if (getProductCategory(product) === "unstitched_dyeing_tailoring") {
    return hasEnoughFabricForSmallestSize(product);
  }

  return positiveNumber(product?.inventory_qty) > 0;
}
export function stockBadgeText(product: ProductRow) {
  if (isMadeOnOrderProduct(product)) return "Made on order";

  if (isStitchedReadyProduct(product)) {
    const info = getStitchedInventorySummary(product);

    if (!info.hasStock) return "Out of stock";

    if (!info.availableSizes) return `${info.totalQty} left`;
    const sizeText =
      info.availableSizes === 1 ? "1 size" : `${info.availableSizes} sizes`;

    return `${sizeText} · ${info.totalQty} left`;
  }

  const qty = positiveNumber(product?.inventory_qty);
  if (qty <= 0) return "Out of stock";
  if (
    getProductCategory(product) === "unstitched_dyeing_tailoring" &&
    !hasEnoughFabricForSmallestSize(product)
  ) {
    return "Out of stock";
  }
  return isUnstitchedProduct(product)
    ? `Stock: ${formatStockQty(qty)} m`
    : `Stock: ${formatStockQty(qty)}`;
}

export function productCategoryCardLabel(product: ProductRow) {
  const category = getProductCategory(product);

  if (category === "stitched_ready") {
    return isMadeOnOrderProduct(product) ? "Made-on-order" : "Ready-to-wear";
  }

  if (category === "unstitched_dyeing_tailoring") {
    return "Unstitched + dyeing + tailoring";
  }

  if (category === "unstitched_dyeing") {
    return "Unstitched + dyeing";
  }

  if (category === "unstitched_plain" || isUnstitchedProduct(product)) {
    return "Unstitched plain fabric";
  }

  return isMadeOnOrderProduct(product) ? "Made-on-order" : "Product";
}
export function getComparablePkr(price: any) {
  const keys = getProductSaleKeys(price);
  if (!keys) return null;
  return positiveNumber(price[keys.priceKey]) || getActiveProductSale(price)?.currentCostPkr || null;
}

export function formatPrice(price: any): string {
  const amount = getComparablePkr(price);
  return amount ? formatPkr(amount) + (getProductSaleKeys(price)?.unitSuffix ?? "") : "Price not set";
}

export type Names = Record<string, Record<string, string>>;
export type Sort = "Newest" | "Price low to high" | "Price high to low";

export function labels(ids: unknown, names?: Record<string, string>) {
  return normalizeIds(ids).map((id) => names ? names[id] : id).filter(Boolean).join(", ").replaceAll("_", " ");
}

const tones = {
  Blush: /blush|pink|rose|peach|coral|mauve/,
  Sage: /sage|green|mint|olive|pista/,
  Ivory: /ivory|white|cream|beige|champagne/,
};

export function matchesProduct(p: ProductRow, f: FiltersState | null, names: Names, query: string) {
  if (!productHasBuyerVisibleStock(p)) return false;
  const s = p.spec ?? {};
  if (f) {
    if (f.vendorIds.length && !f.vendorIds.includes(String(p.vendor_id))) return false;
    if (f.productCategoryIds.length && !f.productCategoryIds.some(kind =>
      kind === "unstitched" ? isUnstitchedProduct(p) : kind === "stitched_made_order"
        ? isMadeOnOrderProduct(p) : !isMadeOnOrderProduct(p) && isStitchedReadyProduct(p))) return false;
    if (f.minCostPkr !== null || f.maxCostPkr !== null) {
      const cost = getComparablePkr(p.price);
      if (cost === null || cost < (f.minCostPkr ?? 0) || cost > (f.maxCostPkr ?? Infinity)) return false;
    }
    for (const key of ["dressTypeIds", "fabricTypeIds", "colorShadeIds", "workTypeIds",
      "workDensityIds", "originCityIds", "wearStateIds"] as const) {
      if (!anyOverlap(f[key], s[key])) return false;
    }
    if (!workSubTypesMatch(f.workSubTypeMap, s.workSubTypeMap)) return false;
    if (f.occasion === "Fabrics" && !isUnstitchedProduct(p)) return false;
  }

  if (!query.trim() && (!f || (f.tone === "Any" && f.occasion !== "Everyday" && f.occasion !== "Festive"))) return true;
  const description = [p.title, s.occasion, s.occasionNames, s.description, s.more_description, s.dressTypeNames, s.fabricTypeNames,
    s.colorShadeIds, s.colorShadeNames, s.colorShadeLabels, s.workTypeNames, s.colors, s.colours,
    ...Object.keys(names).map(key => labels(s[key], names[key]))].join(" ").toLowerCase();
  if (f?.tone && f.tone !== "Any" && !tones[f.tone].test(description)) return false;
  const festive = /festive|party|bridal|\bformal\b|wedding|\beid\b|leh[ea]?nga|gharara|sharara|zari|zardozi|sequin/.test(description);
  if (f?.occasion === "Festive" && !festive) return false;
  if (f?.occasion === "Everyday" && (festive || isUnstitchedProduct(p))) return false;
  const occasion = festive ? "festive" : isUnstitchedProduct(p) ? "fabrics" : "everyday";
  const text = [description, p.product_code, productCategoryCardLabel(p), occasion].join(" ").toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every(word => text.includes(word));
}

export function sortProducts(rows: ProductRow[], sort: Sort) {
  if (sort === "Newest") return rows; // The service paginates in descending date order.
  return rows.sort((a, b) => {
    const left = getComparablePkr(a.price);
    const right = getComparablePkr(b.price);
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return sort === "Price low to high" ? left - right : right - left;
  });
}

export function filterCount(f: FiltersState) {
  return [f.dressTypeIds, f.fabricTypeIds, f.colorShadeIds, f.workTypeIds,
    f.workDensityIds, f.originCityIds, f.wearStateIds, f.productCategoryIds, f.vendorIds]
    .filter(ids => ids.length).length + Number(f.minCostPkr !== null || f.maxCostPkr !== null)
    + Number(f.tone !== "Any") + Number(f.occasion !== "For you");
}
