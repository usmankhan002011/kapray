import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Image, Pressable, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { AppLoading } from "@/components/ui/AppLoading";
import { AppButton } from "@/components/ui/AppButton";
import StandardFilterDisplay from "@/components/ui/StandardFilterDisplay";
import { shop } from "@/constants/shop";
import { radii, ui } from "@/constants/theme";
import { getDressTypes, type DressTypeItem } from "@/utils/supabase/dressType";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setDressTypeIds } from "@/store/filtersSlice";

const DRESS_TYPE_LOCAL_IMAGES: Record<string, any> = {
  lehnga_set: require("@/assets/dress-types-images/LEHNGA_SET.png"),
  maxi_gown: require("@/assets/dress-types-images/MAXI_GOWN.png"),
  peshwas_frock: require("@/assets/dress-types-images/PESHWAS_FROCK.png"),
  saree: require("@/assets/dress-types-images/SAREE.png"),
  sharara: require("@/assets/dress-types-images/SHARARA.png"),
  shirt_and_bottom_set: require("@/assets/dress-types-images/SHIRT_AND_BOTTOM_SET.png"),
  dupatta: require("@/assets/dress-types-images/DUPATTA.png"),
  farchi_lehnga: require("@/assets/dress-types-images/FARCHI_LEHNGA.png"),
  gharara: require("@/assets/dress-types-images/GHARARA.png"),
  blouse: require("@/assets/dress-types-images/BLOUSE.png")
};

function formatDressLabel(name: string) {
  return name
    .replace(/_/g, " ")
    .replace(/\band\b/gi, "&")
    .replace(/\bfarchi\b/gi, "Farshi")
    .replace(/\s+set\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function DressTypesScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const current = useAppSelector(s => s.filters.dressTypeIds);
  const [selected, setSelected] = useState(current);
  const [items, setItems] = useState<DressTypeItem[]>();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (error) return;
    let active = true;
    getDressTypes().then(rows => { if (active) setItems(rows); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [error]);

  return (
    <StandardFilterDisplay title="Dress type" onBack={() => router.back()} onAny={() => setSelected([])}
      nextLabel="Apply" onNext={() => { dispatch(setDressTypeIds(selected)); router.back(); }}>
      <ScrollView contentContainerStyle={shop.page}>
        {error ? <AppButton label="Try again" onPress={() => setError(false)} />
          : !items ? <AppLoading label="Loading dress types…" />
          : <AppText variant="label" style={ui.muted}>{items.length ? "Select as many shapes as you like." : "No dress types available."}</AppText>}
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 }}>
          {items?.map(item => {
            const id = String(item.id);
            const on = selected.includes(id);
            const image = DRESS_TYPE_LOCAL_IMAGES[item.code];
            return (
              <Pressable key={id} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                onPress={() => setSelected(on ? selected.filter(v => v !== id) : [...selected, id])}
                style={[ui.card, { width: "48%", padding: 8, gap: 8 }, on && shop.selected]}>
                {image && <Image source={image} style={{ width: "100%", aspectRatio: 1.25, borderRadius: radii.control }} />}
                <AppText variant="label" style={ui.center}>{on ? "✓ " : ""}{formatDressLabel(item.name)}</AppText>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </StandardFilterDisplay>
  );
}
