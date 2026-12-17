import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Image, Pressable, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { AppLoading } from "@/components/ui/AppLoading";
import { AppText } from "@/components/ui/AppText";
import { shop } from "@/constants/shop";
import { palette, radii, ui } from "@/constants/theme";
import { getShopVendors, type ShopVendor } from "@/services/shops/shops";
import { getVendorMediaUrl } from "@/services/media/media";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setVendorIds } from "@/store/filtersSlice";
import { ShopIcon } from "./ShopIcon";
import { ShopSearch } from "./ShopSearch";

export default function VendorDirectory({ picker = false }: { picker?: boolean }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const ids = useAppSelector(s => s.filters.vendorIds);
  const [selected, setSelected] = useState(ids);
  const [query, setQuery] = useState("");
  const [vendors, setVendors] = useState<ShopVendor[]>();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (error) return;
    let active = true;
    getShopVendors().then(rows => { if (active) setVendors(rows); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [error]);

  const term = query.trim().toLowerCase();
  const shops = vendors?.filter(v => v.shop_name?.trim() && v.shop_name.toLowerCase().includes(term));
  return (
    <View style={ui.screen}>
      <FlatList data={shops ?? []} keyExtractor={item => String(item.id)}
        keyboardShouldPersistTaps="handled" contentContainerStyle={shop.page}
        ListHeaderComponent={<View style={{ gap: 14 }}>
          {picker ? <View style={shop.between}>
            <ShopIcon name="arrow-left" label="Back" onPress={() => router.back()} />
            <AppText variant="subheading">Shops</AppText>
            <AppButton variant="link" label="Clear" onPress={() => setSelected([])} />
          </View> : <>
            <AppText variant="caption" style={shop.eyebrow}>Discover</AppText>
            <AppText variant="heading" accessibilityRole="header">Meet the makers.</AppText>
            <Image source={require("@/assets/branding/collection.jpg")}
              style={{ width: "100%", height: 150, borderRadius: radii.card, borderTopLeftRadius: 72 }} />
          </>}
          <View style={shop.row}><ShopSearch value={query} onChange={setQuery} placeholder="Search by shop name" /></View>
          <AppText variant="caption" style={ui.muted}>{picker ? "Choose one or more shops to filter pieces." : "Explore collections, services and reviews."}</AppText>
        </View>}
        renderItem={({ item }) => {
          const id = String(item.id);
          const active = picker && selected.includes(id);
          const image = getVendorMediaUrl(item.profile_image_path);
          return (
            <Pressable accessibilityRole={picker ? "checkbox" : "button"} accessibilityState={picker ? { checked: active } : {}}
              onPress={() => picker ? setSelected(active ? selected.filter(v => v !== id) : [...selected, id])
                : router.push({ pathname: "/(buyer)/view-profile", params: { vendorId: id } })}
              style={[ui.card, shop.row, active && shop.selected]}>
              <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: palette.blush, justifyContent: "center" }}>
                {image ? <Image source={{ uri: image }} style={{ width: 50, height: 50, borderRadius: 25 }} />
                  : <AppText variant="subheading" style={ui.center}>{item.shop_name?.trim()[0]?.toUpperCase()}</AppText>}
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <AppText variant="button">{item.shop_name}</AppText>
                {!picker && <AppText variant="caption" style={shop.link}>Visit shop</AppText>}
              </View>
              <Feather name={picker ? active ? "check-circle" : "circle" : "arrow-up-right"} size={18} color={palette.brand} />
            </Pressable>
          );
        }}
        ListEmptyComponent={error ? <AppButton variant="secondary" label="Retry loading shops" onPress={() => setError(false)} />
          : !vendors ? <AppLoading label="Finding shops…" /> : <AppText style={ui.center}>No shops found.</AppText>} />
      {picker && <View style={shop.footer}><AppButton label={selected.length ? `Apply (${selected.length})` : "All shops"}
        onPress={() => { dispatch(setVendorIds(selected)); router.back(); }} /></View>}
    </View>
  );
}
