import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FlatList, Pressable, ScrollView, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { AppLoading } from "@/components/ui/AppLoading";
import { AppModal } from "@/components/ui/AppModal";
import { AppText } from "@/components/ui/AppText";
import { KaprayBrand } from "@/components/ui/KaprayBrand";
import { occasions, shop, sorts } from "@/constants/shop";
import { palette, ui } from "@/constants/theme";
import { useCatalog } from "@/hooks/useCatalog";
import { useFavourites } from "@/hooks/useFavourites";
import { resetAllFilters, setOccasion } from "@/store/filtersSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { filterCount, labels, matchesProduct, sortProducts, type ProductRow, type Sort } from "@/utils/kapray/catalog";
import { Campaign } from "./Campaign";
import { ProductCard } from "./ProductCard";
import { ShopIcon } from "./ShopIcon";
import { ShopSearch } from "./ShopSearch";
import { StyleFinder } from "./StyleFinder";

type Props = { saved?: boolean; vendorId?: number; intro?: ReactNode };

export default function Catalogue({ saved, vendorId, intro }: Props) {
  const list = useRef<FlatList<ProductRow>>(null);
  const router = useRouter();
  const dispatch = useAppDispatch();
  const home = !saved && !vendorId;
  const filters = useAppSelector(s => home ? s.filters : null);
  const favourites = useFavourites();
  const ids = saved ? favourites : null;
  const vendors = filters?.vendorIds;
  const scope = useMemo(() => ({
    vendorIds: vendorId ? [String(vendorId)] : vendors,
    savedIds: ids ? Array.from(ids) : undefined,
  }), [vendorId, vendors, ids]);
  const { products, names, busy, more, error, load } = useCatalog(scope);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("Newest");
  const [modal, setModal] = useState<"sort" | "finder" | null>(null);
  const [expanded, setExpanded] = useState(false);
  const count = filters ? filterCount(filters) : 0;
  const browsing = home && !query && count === 0;
  const preview = browsing && !expanded;
  const results = useMemo(() => sortProducts(products.filter(
    p => matchesProduct(p, filters, names, query)), sort), [products, filters, names, query, sort]);

  // A filtered-out page must not hide later matches or strand an empty grid.
  useEffect(() => {
    if (busy || error || !more || results.length >= (preview ? 2 : 8)) return;
    const timer = setTimeout(() => void load(), 200);
    return () => clearTimeout(timer);
  }, [busy, error, more, results, load, preview]);

  function clear() {
    if (home) dispatch(resetAllFilters());
    setQuery("");
    setExpanded(false);
    setSort("Newest");
  }

  const header = (
    <View style={{ gap: 16 }}>
      {intro}
      {filters && (
        <View style={shop.between}>
          <Pressable accessibilityRole="button" accessibilityLabel="Filter by origin city" style={{ flex: 1 }}
            onPress={() => router.push({ pathname: "/origin-city", params: { from: "results-filters" } })}>
            <AppText variant="caption" style={ui.muted}>Shop by origin</AppText>
            <AppText variant="caption" numberOfLines={1}>
              {labels(filters.originCityIds, names.originCityIds) || "All cities"} <Feather name="chevron-down" size={12} />
            </AppText>
          </Pressable>
          <KaprayBrand />
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            <ShopIcon label="Track orders" name="package" onPress={() => router.push("/orders/track")} />
          </View>
        </View>
      )}
      {!vendorId && <View style={{ gap: 5 }}>
        <AppText variant="heading" accessibilityRole="header" style={shop.headline}>
          {saved ? "Your saved pieces" : browsing ? "Your next favourite is here." : "Explore the collection"}
        </AppText>
        <AppText variant="caption" style={ui.muted}>
          {saved ? "Pieces you’ve saved on this device." : browsing ? "Everyday ease. A little occasion. All you." : "Search by name, fabric, colour or product code."}
        </AppText>
      </View>}
      <View style={shop.row}>
        <ShopSearch value={query} onChange={setQuery} placeholder="Search lawn, festive, organza…" />
        {home && <ShopIcon name="sliders" label={`Filters (${count})`} active
          onPress={() => router.push("/results-filters")} />}
        {!preview && <ShopIcon name="bar-chart-2" label="Sort products" onPress={() => setModal("sort")} />}
      </View>
      {preview && <Campaign />}
      {filters && (
        <>
          <View style={shop.between}>
            <AppText variant="subheading" style={{ flexShrink: 1 }}>
              {preview ? "A few things you’ll love" : count ? `${count} active filter${count > 1 ? "s" : ""}` : "All pieces"}
            </AppText>
            <AppButton variant="link" label={preview ? "See all" : count || query ? "Clear all" : "Back to edits"}
              onPress={preview ? () => setExpanded(true) : clear} />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
            {occasions.map(value => (
              <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: filters.occasion === value }}
                style={[shop.pill, filters.occasion === value && shop.selected]} onPress={() => dispatch(setOccasion(value))}>
                <AppText variant="caption">{value}</AppText>
              </Pressable>
            ))}
          </ScrollView>
          {!preview && <View style={shop.between}>
            <AppText variant="caption" style={[ui.muted, { flex: 1 }]}>
              {[filters.tone !== "Any" && filters.tone, filters.maxCostPkr != null && `Up to Rs. ${filters.maxCostPkr.toLocaleString()}`, sort].filter(Boolean).join(" · ")}
            </AppText>
            <AppButton variant="link" label="Style Finder" onPress={() => setModal("finder")} />
          </View>}
        </>
      )}
    </View>
  );

  return (
    <View style={ui.screen}>
      <FlatList ref={list} style={ui.screen} keyboardShouldPersistTaps="handled" contentContainerStyle={shop.page}
        data={preview ? results.slice(0, 2) : results} keyExtractor={p => String(p.id)} numColumns={2}
        ListHeaderComponent={header} columnWrapperStyle={{ justifyContent: "space-between" }}
        renderItem={({ item }) => <ProductCard item={item} names={names} />}
        onEndReached={() => { if (!preview && results.length && more && !busy && !error) void load(); }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={!busy && !error && !more ? (
          <View style={shop.empty}>
            <AppText variant="subheading">{saved && !ids?.size ? "No saved pieces yet" : "No matching pieces"}</AppText>
            <AppText variant="label" style={[ui.center, ui.muted]}>
              {saved && !ids?.size ? "Tap a heart to keep a piece here." : count || query ? "Try a different search or remove a filter." : "Check back for new arrivals."}
            </AppText>
            {saved && !ids?.size && <AppButton label="Explore pieces" onPress={() => router.navigate("/(tabs)")} />}
          </View>
        ) : undefined}
        ListFooterComponent={<View style={{ gap: 16, paddingBottom: 12 }}>
          {busy ? <AppLoading label="Finding pieces…" /> : error ? (
            <AppButton variant="secondary" label="Couldn’t load pieces · Retry" onPress={() => load(!products.length)} />
          ) : more && !preview ? <AppButton variant="secondary" label="Load more" onPress={() => load()} /> : null}
          {preview && <Pressable accessibilityRole="button" accessibilityLabel="Style Finder" onPress={() => setModal("finder")}
            style={[ui.card, shop.between, { backgroundColor: palette.sage }]}>
            <Feather name="star" size={21} color={palette.brand} />
            <View style={{ flex: 1, paddingHorizontal: 6 }}>
              <AppText variant="subheading">Find your style</AppText>
              <AppText variant="caption">Choose an occasion, colour and budget.</AppText>
            </View>
            <Feather name="arrow-right" size={18} color={palette.brand} />
          </Pressable>}
        </View>} />
      {modal === "sort" && <AppModal title="Sort pieces" onClose={() => setModal(null)}>
        {sorts.map(value => <AppButton key={value} variant={value === sort ? "primary" : "secondary"}
          label={value} onPress={() => { setSort(value); setModal(null); }} />)}
      </AppModal>}
      {modal === "finder" && <StyleFinder onClose={() => setModal(null)} onApply={() => {
        setModal(null);
        setExpanded(true);
        list.current?.scrollToOffset({ offset: 0, animated: false });
      }} />}
    </View>
  );
}
