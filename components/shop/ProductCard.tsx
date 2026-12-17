import { useRouter } from "expo-router";
import { Image, Pressable, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AppText } from "@/components/ui/AppText";
import { palette, radii, ui } from "@/constants/theme";
import { fontFamilies } from "@/constants/typography";
import { getCatalogProductMediaUrl } from "@/services/catalog/catalog";
import { firstImagePath, formatPrice, labels, productCategoryCardLabel, stockBadgeText, type Names, type ProductRow } from "@/utils/kapray/catalog";
import { getActiveProductSale } from "@/utils/kapray/productSale";
import { SaveButton } from "./SaveButton";

export function ProductCard({ item, names }: { item: ProductRow; names: Names }) {
  const router = useRouter();
  const url = getCatalogProductMediaUrl(firstImagePath(item.media));
  const sale = getActiveProductSale(item.price);
  const fabric = labels(item.spec?.fabricTypeIds, names.fabricTypeIds);
  const stock = stockBadgeText(item);
  const title = item.title || item.product_code || "View piece";
  return (
    <View style={{ width: "48.4%" }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`View ${title}`}
        onPress={() => router.push({ pathname: "/(buyer)/view-product", params: { id: String(item.id), from: "results" } })}
        style={({ pressed }) => ({ gap: 4, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ aspectRatio: 0.8, width: "100%", backgroundColor: palette.neutral, marginBottom: 5,
          borderRadius: radii.card, overflow: "hidden", justifyContent: "center", alignItems: "center" }}>
          {url ? <Image source={{ uri: url }} style={{ width: "100%", height: "100%" }} />
            : <Feather name="image" color={palette.muted} size={24} />}
          {sale && <AppText variant="caption" style={{ position: "absolute", left: 9, top: 12,
            backgroundColor: palette.blush, color: palette.accent, paddingHorizontal: 6, borderRadius: 5 }}>
            −{sale.discountPercent}%
          </AppText>}
        </View>
        <AppText variant="label" style={{ fontFamily: fontFamilies.bold }} numberOfLines={2}>{title}</AppText>
        <AppText variant="caption" style={ui.muted} numberOfLines={2}>
          {[fabric, productCategoryCardLabel(item)].filter(Boolean).join(" · ")}
        </AppText>
        <AppText variant="label" style={{ fontFamily: fontFamilies.bold, color: sale ? palette.accent : palette.text }}>
          {sale?.currentLabel ?? formatPrice(item.price)}
        </AppText>
        {sale && <AppText variant="caption" style={[ui.muted, { textDecorationLine: "line-through" }]}>{sale.previousLabel}</AppText>}
        {stock !== "Made on order" && <AppText variant="caption" style={ui.muted}>{stock}</AppText>}
      </Pressable>
      <View style={{ position: "absolute", right: 8, top: 8 }}><SaveButton id={item.id} title={title} /></View>
    </View>
  );
}
