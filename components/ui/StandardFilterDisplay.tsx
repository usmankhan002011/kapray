import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { AppButton } from "./AppButton";
import { AppText } from "./AppText";
import { ShopIcon } from "@/components/shop/ShopIcon";
import { shop } from "@/constants/shop";
import { radii as apRadii, screenColors as apColors, ui } from "@/constants/theme";
import { fontFamilies } from "@/constants/typography";

type Props = {
  title: string;
  onBack?: () => void;
  onAny?: () => void;
  onNext?: () => void;
  anyLabel?: string;
  nextLabel?: string;
  children: ReactNode;
};

export default function StandardFilterDisplay({ title, onBack, onAny, onNext, anyLabel = "Any", nextLabel, children }: Props) {
  const { from } = useLocalSearchParams();
  return (
    <View style={ui.screen}>
      <View style={[shop.between, shop.footer]}>
        {onBack && <ShopIcon name="arrow-left" label="Back" onPress={onBack} />}
        <AppText variant="subheading" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</AppText>
        {onAny && <AppButton variant="link" label={anyLabel} onPress={onAny} />}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
      {onNext && <View style={shop.footer}>
        <AppButton label={nextLabel ?? (from === "results-filters" ? "Done" : "Next")} onPress={onNext} />
      </View>}
    </View>
  );
}


export const optionStyles = StyleSheet.create({
  card: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: apRadii.card,
    borderColor: apColors.border,
    backgroundColor: apColors.cardBg,
    marginBottom: 10
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },

  label: {
    fontSize: 14,
    color: apColors.text,
    fontFamily: fontFamilies.bold
  }
});
