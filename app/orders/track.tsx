// app/orders/track.tsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  ScrollView,
  View,
} from "react-native";
import { ShopIcon } from "@/components/shop/ShopIcon";
import { AppButton } from "@/components/ui/AppButton";
import { AppField } from "@/components/ui/AppField";
import { AppLoading } from "@/components/ui/AppLoading";
import { AppText } from "@/components/ui/AppText";
import { ui } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { useRouter } from "expo-router";
import {
  getReviewedOrderIds,
  getTrackedOrders,
  searchOrderVendors,
  type OrderTrackingVendor,
} from "@/services/orders/orderTracking";
import {
  apColors as stylesVars,
  apFontFamily,
  apRadii,
} from "@/components/product/addProductStyles";

type OrderRow = {
  id: number;
  created_at: string;
  order_no: string | null;
  status: string;

  buyer_name: string;
  buyer_mobile: string;
  city: string;

  product_code_snapshot: string;
  title_snapshot: string;

  total_pkr: number | null;
  currency: string;

  vendor_id: number;
  spec_snapshot?: any;
  has_review?: boolean;
};

function norm(v: unknown) {
  return (v == null ? "" : String(v)).trim();
}

function normLower(v: unknown) {
  return norm(v).toLowerCase();
}

function safeText(v: any) {
  const t = String(v ?? "").trim();
  return t.length ? t : "—";
}

function cleanText(v: any) {
  const t = String(v ?? "").trim();
  return t.length ? t : "";
}

function designText(value: unknown, fallback = "") {
  const s = String(value ?? "").trim();
  if (!s || s === "â€”" || s === "—" || s === "Ã¢â‚¬â€") {
    return fallback;
  }

  return (
    s
      .replace(/^(?:Variant|Style)\s+\d+\s*:\s*/i, "")
      .replace(/^(?:Variant|Style)\s+\d+$/i, "")
      .trim() || fallback
  );
}

type SelectionLabel = "style" | "design";

function normalizeSelectionLabel(
  value: unknown,
  fallback: SelectionLabel = "design",
): SelectionLabel {
  const s = String(value ?? "")
    .trim()
    .toLowerCase();
  return s === "style" || s === "styles" ? "style" : fallback;
}

function selectionLabelText(label: SelectionLabel) {
  return label === "style" ? "style" : "design";
}

function selectionLabelTitle(label: SelectionLabel) {
  return label === "style" ? "Style" : "Design";
}

function humanizeCat(v: any) {
  const s = String(v ?? "").trim();
  if (!s) return "—";
  return s
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function money(currency: string, v: any) {
  if (v == null || v === "") return `${currency} —`;
  const n = typeof v === "number" ? v : Number(v);
  if (Number.isNaN(n)) return `${currency} —`;
  return `${currency} ${n.toLocaleString()}`;
}

function numOrNull(v: any): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function getSelectedVariant(spec: any) {
  const selectedVariantSnapshot =
    spec?.selected_stitched_variant &&
    typeof spec.selected_stitched_variant === "object"
      ? spec.selected_stitched_variant
      : spec?.selected_variant && typeof spec.selected_variant === "object"
        ? spec.selected_variant
        : {};
  const label = normalizeSelectionLabel(
    spec?.selected_variant_label ??
      selectedVariantSnapshot?.selection_label ??
      selectedVariantSnapshot?.selected_variant_label ??
      selectedVariantSnapshot?.styleLabel ??
      selectedVariantSnapshot?.style_label,
  );
  const title = designText(cleanText(spec?.selected_variant_title));
  const size = cleanText(spec?.selected_variant_size);
  const color = cleanText(spec?.selected_variant_color);
  const price = numOrNull(spec?.selected_variant_price_pkr);

  return {
    hasVariant: !!(title || size || color || price != null),
    label,
    title,
    size,
    color,
    price,
  };
}

export default function TrackOrdersScreen() {
  const buyerId = useAppSelector((state) => state.buyer.userId);
  return <TrackOrders key={buyerId ?? "guest"} buyerId={buyerId} />;
}

function TrackOrders({ buyerId }: { buyerId: string | null | undefined }) {
  const router = useRouter();

  const [buyerName, setBuyerName] = useState("");
  const [buyerMobile, setBuyerMobile] = useState("");

  const [vendorQuery, setVendorQuery] = useState("");
  const [vendorResult, setVendorResult] = useState<{ query: string; rows: OrderTrackingVendor[] } | null>(null);
  const [selectedVendor, setSelectedVendor] = useState<OrderTrackingVendor | null>(null);

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [searched, setSearched] = useState(false);

  const buyerNameTrim = useMemo(() => norm(buyerName), [buyerName]);
  const buyerMobileTrim = useMemo(() => norm(buyerMobile), [buyerMobile]);

  const canSearch = useMemo(() => {
    return !buyerMobileTrim || buyerMobileTrim.length >= 10;
  }, [buyerMobileTrim]);

  const query = norm(vendorQuery);
  const vendorLoading = query.length >= 2 && vendorResult?.query !== query;
  const vendorOptions = vendorResult?.query === query ? vendorResult.rows : [];

  useEffect(() => {
    if (query.length < 2 || selectedVendor) return;
    let current = true;
    searchOrderVendors(query)
      .then((rows) => {
        if (current) setVendorResult({ query, rows });
      })
      .catch((error) => {
        if (!current) return;
        console.warn("vendor search error:", error);
        setVendorResult({ query, rows: [] });
      });
    return () => { current = false; };
  }, [query, selectedVendor]);

  const clearVendor = () => {
    setSelectedVendor(null);
    setVendorQuery("");
    setVendorResult(null);
  };

  const searchOrders = useCallback(async () => {
    if (!canSearch) return;

    try {
      setLoading(true);
      setSearched(true);

      const mobile = buyerMobileTrim;
      const name = buyerNameTrim;

      const data = await getTrackedOrders({
        buyerMobile: mobile,
        buyerName: name,
        vendorId: selectedVendor?.id,
      });

      const mapped: OrderRow[] = (data ?? []).map((o: any) => ({
        id: Number(o.id),
        created_at: String(o.created_at),
        order_no: o.order_no ?? null,
        status: String(o.status ?? "placed"),
        buyer_name: String(o.buyer_name ?? ""),
        buyer_mobile: String(o.buyer_mobile ?? ""),
        city: String(o.city ?? ""),
        product_code_snapshot: String(o.product_code_snapshot ?? ""),
        title_snapshot: String(o.title_snapshot ?? ""),
        total_pkr: o.total_pkr != null ? Number(o.total_pkr) : null,
        currency: String(o.currency ?? "PKR"),
        vendor_id: Number(o.vendor_id ?? 0),
        spec_snapshot: o.spec_snapshot ?? {},
        has_review: false,
      }));

      const deliveredIds = mapped
        .filter((o) => normLower(o.status) === "delivered")
        .map((o) => o.id);

      if (deliveredIds.length) {
        try {
          const reviewedIds = new Set<number>(
            await getReviewedOrderIds(deliveredIds),
          );

          mapped.forEach((row) => {
            row.has_review = reviewedIds.has(row.id);
          });
        } catch (error: any) {
          console.warn("review lookup error:", error?.message ?? error);
        }
      }

      setRows(mapped);
    } catch (e: any) {
      console.warn("track orders error:", e?.message ?? e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [buyerMobileTrim, buyerNameTrim, canSearch, selectedVendor]);

  const renderVendorOption = (item: OrderTrackingVendor) => {
    const label = safeText(item.shop_name || `Vendor #${item.id}`);

    return (
      <Pressable
        key={item.id}
        onPress={() => {
          setSelectedVendor(item);
          setVendorResult(null);
        }}
        style={({ pressed }) => [
          styles.vendorOption,
          pressed && styles.pressed,
        ]}
      >
        <AppText variant="label" numberOfLines={1}>{label}</AppText>
      </Pressable>
    );
  };

  const renderItem = ({ item }: { item: OrderRow }) => {
    const orderLabel = item.order_no || `Order #${item.id}`;
    const amount = money(item.currency, item.total_pkr);
    const status = normLower(item.status);

    const spec =
      item.spec_snapshot && typeof item.spec_snapshot === "object"
        ? item.spec_snapshot
        : {};

    const dressCat = humanizeCat(
      spec?.product_category ?? spec?.dress_category ?? spec?.dress_cat ?? "",
    );

    const selectedVariant = getSelectedVariant(spec);
    const showReviewSubmitted = status === "delivered" && !!item.has_review;

    return (
      <Pressable
        onPress={() =>
          router.push({
            pathname: "/flow/orders/[id]" as any,
            params: { id: String(item.id), from: "track" },
          })
        }
        style={({ pressed }) => [
          styles.card,
          pressed && styles.pressed,
          status === "placed" && styles.cardNewRed,
        ]}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.orderNo} numberOfLines={1}>
            {orderLabel}
          </Text>
          <Text
            style={[
              styles.badge,
              status === "placed" ? styles.badgeRed : styles.badgeBlue,
            ]}
            numberOfLines={1}
          >
            {humanizeCat(item.status)}
          </Text>
        </View>

        <Text style={styles.line} numberOfLines={1}>
          {item.title_snapshot} • {item.product_code_snapshot}
        </Text>

        <Text style={styles.small} numberOfLines={1}>
          Category: {dressCat}
        </Text>

        {selectedVariant.hasVariant ? (
          <View style={styles.variantBox}>
            <Text style={styles.variantTitle} numberOfLines={1}>
              Selected {selectionLabelTitle(selectedVariant.label)}:{" "}
              {selectedVariant.title ||
                `Ready-to-wear ${selectionLabelText(selectedVariant.label)}`}
            </Text>

            <Text style={styles.variantMeta} numberOfLines={1}>
              {selectedVariant.size ? `Size: ${selectedVariant.size}` : ""}
              {selectedVariant.size && selectedVariant.color ? " • " : ""}
              {selectedVariant.color ? `Color: ${selectedVariant.color}` : ""}
              {(selectedVariant.size || selectedVariant.color) &&
              selectedVariant.price != null
                ? " • "
                : ""}
              {selectedVariant.price != null
                ? money(item.currency, selectedVariant.price)
                : ""}
            </Text>
          </View>
        ) : null}

        <View style={styles.rowBetween}>
          <Text style={styles.small} numberOfLines={1}>
            Buyer: {item.buyer_name} ({item.buyer_mobile})
          </Text>
          <Text style={styles.small} numberOfLines={1}>
            {amount}
          </Text>
        </View>

        <Text style={styles.small} numberOfLines={1}>
          City: {item.city || "—"}
        </Text>

        {showReviewSubmitted ? (
          <View style={styles.reviewPill}>
            <Text style={styles.reviewPillText}>Review submitted</Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  const selectedVendorLabel = useMemo(() => {
    if (!selectedVendor) return "";
    return safeText(
      selectedVendor.shop_name || `Vendor #${selectedVendor.id}`,
    );
  }, [selectedVendor]);

  const header = (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <ShopIcon name="arrow-left" label="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)")} />
        <AppText variant="heading" accessibilityRole="header">Track order</AppText>
      </View>
      <AppText variant="label" style={ui.muted}>
        {buyerId ? "Search orders placed with your account." : "Sign in with the account you used at checkout."}
      </AppText>
      {!buyerId ? (
        <AppButton label="Sign in" arrow onPress={() => router.push({
          pathname: "/(auth)/buyer/signin", params: { redirectTo: "/orders/track" },
        })} />
      ) : (
        <View style={ui.card}>
          <AppField label="Buyer mobile (optional)" placeholder="03XXXXXXXXX" keyboardType="phone-pad"
            value={buyerMobile} onChangeText={setBuyerMobile}
            error={canSearch ? undefined : "Enter at least 10 digits or leave this field blank."} />
          <AppField label="Buyer name (optional)" placeholder="e.g. Arif" value={buyerName} onChangeText={setBuyerName} />
          {selectedVendor ? (
            <View style={styles.selectedVendorRow}>
              <View style={{ flex: 1 }}>
                <AppText variant="label" numberOfLines={1}>{selectedVendorLabel}</AppText>
                <AppText variant="caption" style={ui.muted}>Filter applied</AppText>
              </View>
              <AppButton variant="link" label="Clear" onPress={clearVendor} />
            </View>
          ) : (
            <>
              <AppField label="Vendor (optional)" placeholder="Type at least 2 letters"
                value={vendorQuery} onChangeText={setVendorQuery} />
              {vendorLoading && <AppLoading label="Searching vendors…" />}
              {vendorOptions.length > 0 && (
                <ScrollView style={styles.vendorOptionsBox} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                  {vendorOptions.map(renderVendorOption)}
                </ScrollView>
              )}
            </>
          )}
          <AppButton label="Track order" loading={loading} disabled={!canSearch} onPress={searchOrders} />
        </View>
      )}
    </View>
  );

  return (
    <FlatList style={ui.screen} contentContainerStyle={styles.list}
      data={buyerId && !loading ? rows : []} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      keyExtractor={(item) => String(item.id)} renderItem={renderItem} ListHeaderComponent={header}
      ListEmptyComponent={buyerId && !loading ? (
        <View style={styles.empty}>
          <AppText variant="emphasis">{searched ? "No orders found" : "Search to view orders"}</AppText>
          <AppText variant="label" style={[ui.muted, ui.center]}>Use the filters to narrow down your orders.</AppText>
        </View>
      ) : undefined}
    />
  );
}

const styles = StyleSheet.create({
  vendorOptionsBox: {
    borderWidth: 1,
    borderColor: stylesVars.border,
    borderRadius: apRadii.card,
    overflow: "hidden",
    maxHeight: 220,
    backgroundColor: stylesVars.cardBg,
  },

  vendorOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: stylesVars.borderSoft,
    backgroundColor: stylesVars.cardBg,
  },

  selectedVendorRow: { ...ui.card, flexDirection: "row", alignItems: "center", padding: 10 },

  pressed: {
    opacity: 0.82,
  },

  list: {
    padding: 16,
    gap: 12,
    backgroundColor: stylesVars.bg,
  },

  card: { ...ui.card, gap: 8 },

  cardNewRed: {
    borderColor: stylesVars.dangerBorder,
    backgroundColor: "#FFF7F7",
  },

  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    alignItems: "center",
  },

  orderNo: {
    fontFamily: apFontFamily,
    fontSize: 16,
    fontWeight: "800",
    flex: 1,
    color: stylesVars.text,
    letterSpacing: 0,
  },

  line: {
    fontFamily: apFontFamily,
    fontSize: 13,
    lineHeight: 18,
    color: stylesVars.subText,
    fontWeight: "600",
    letterSpacing: 0,
  },

  small: {
    fontFamily: apFontFamily,
    fontSize: 12,
    lineHeight: 18,
    color: stylesVars.mutedText,
    fontWeight: "500",
    letterSpacing: 0,
  },

  variantBox: {
    borderTopWidth: 1,
    borderTopColor: stylesVars.border,
    paddingTop: 8,
    gap: 3,
  },

  variantTitle: {
    fontFamily: apFontFamily,
    fontSize: 13,
    lineHeight: 18,
    color: stylesVars.text,
    fontWeight: "800",
    letterSpacing: 0,
  },

  variantMeta: {
    fontFamily: apFontFamily,
    fontSize: 12,
    lineHeight: 17,
    color: stylesVars.mutedText,
    fontWeight: "600",
    letterSpacing: 0,
  },

  badge: {
    fontFamily: apFontFamily,
    fontSize: 12,
    fontWeight: "800",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: apRadii.control,
    overflow: "hidden",
    letterSpacing: 0,
  },

  badgeRed: {
    color: stylesVars.danger,
    backgroundColor: stylesVars.dangerSoft,
  },

  badgeBlue: {
    color: stylesVars.blue,
    backgroundColor: stylesVars.blueSoft,
  },

  reviewPill: {
    alignSelf: "flex-start",
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: apRadii.control,
    backgroundColor: stylesVars.successSoft,
  },

  reviewPillText: {
    fontFamily: apFontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: stylesVars.success,
    letterSpacing: 0,
  },

  empty: {
    padding: 20,
    gap: 8,
    alignItems: "center",
  },
});
