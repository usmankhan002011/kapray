import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useEffect, useState, type ComponentProps } from "react";
import { Pressable, ScrollView, View } from "react-native";
import StandardFilterDisplay from "@/components/ui/StandardFilterDisplay";
import { AppText } from "@/components/ui/AppText";
import { shop } from "@/constants/shop";
import { palette, ui } from "@/constants/theme";
import { flattenWorkSubTypeNames } from "@/data/workSubTypes";
import { getFilterNames } from "@/services/catalog/catalog";
import { resetAllFilters } from "@/store/filtersSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { labels, type Names } from "@/utils/kapray/catalog";

const categories = { stitched_ready: "Ready to wear", stitched_made_order: "Made to order", unstitched: "Unstitched" };

export default function ResultsFiltersModal() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const f = useAppSelector(s => s.filters);
  const [names, setNames] = useState<Names>({});
  useEffect(() => {
    let active = true;
    getFilterNames().then(data => { if (active) setNames(data); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const cost = [f.minCostPkr !== null && `From Rs. ${f.minCostPkr.toLocaleString()}`,
    f.maxCostPkr !== null && `Up to Rs. ${f.maxCostPkr.toLocaleString()}`].filter(Boolean).join(" · ");
  const rows = [
    ["Dress type", "shopping-bag", "/wizard", labels(f.dressTypeIds, names.dressTypeIds)],
    ["Category", "grid", "/product-category", labels(f.productCategoryIds, categories)],
    ["Shop", "shopping-cart", "/vendor-search", f.vendorIds.length ? `${f.vendorIds.length} selected` : ""],
    ["Price", "tag", "/price-band", cost],
    ["Fabric", "layers", "/fabric", labels(f.fabricTypeIds, names.fabricTypeIds)],
    ["Colour", "droplet", "/color", labels(f.colorShadeIds)],
    ["Work", "scissors", "/work", flattenWorkSubTypeNames(f.workSubTypeMap).join(", ") || labels(f.workTypeIds, names.workTypeIds)],
    ["Work density", "sliders", "/work-density", labels(f.workDensityIds, names.workDensityIds)],
    ["Origin", "map-pin", "/origin-city", labels(f.originCityIds, names.originCityIds)],
    ["Includes", "check-square", "/wear-state", labels(f.wearStateIds, names.wearStateIds)],
  ] as const;
  const close = () => router.canGoBack() ? router.back() : router.replace("/(tabs)");
  return (
    <StandardFilterDisplay title="Filters" onBack={close} anyLabel="Reset all" onAny={() => dispatch(resetAllFilters())}
      nextLabel="Show pieces" onNext={close}>
      <ScrollView contentContainerStyle={[shop.page, { gap: 10 }]}>
        {(f.tone !== "Any" || f.occasion !== "For you") && <AppText variant="label" style={ui.muted}>
          Style Finder · {[f.occasion, f.tone !== "Any" && f.tone].filter(Boolean).join(" · ")}
        </AppText>}
        {rows.map(([label, icon, pathname, value]) => (
          <Pressable key={label} accessibilityRole="button"
            style={[ui.card, shop.row, { paddingVertical: 13 }, !!value && shop.selected]}
            onPress={() => router.push({ pathname, params: { from: "results-filters" } })}>
            <Feather name={icon as ComponentProps<typeof Feather>["name"]} size={18} color={palette.brand} />
            <AppText variant="label">{label}</AppText>
            <View style={{ flex: 1 }}>
              <AppText variant="caption" style={[ui.muted, { textAlign: "right" }]} numberOfLines={2}>{value || "Any"}</AppText>
            </View>
            <Feather name="chevron-right" size={16} color={palette.muted} />
          </Pressable>
        ))}
      </ScrollView>
    </StandardFilterDisplay>
  );
}
