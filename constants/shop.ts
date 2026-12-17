import { StyleSheet } from "react-native";
import { palette, radii } from "./theme";
import { fontFamilies } from "./typography";

export const occasions = ["For you", "Everyday", "Festive", "Fabrics"] as const;
export const tones = ["Any", "Blush", "Sage", "Ivory"] as const;
export const budgets = [7000, 10000, null] as const;
export const sorts = ["Newest", "Price low to high", "Price high to low"] as const;

export const shop = StyleSheet.create({
  page: { padding: 18, gap: 16, width: "100%", maxWidth: 720, alignSelf: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  eyebrow: { fontFamily: fontFamilies.bold, textTransform: "uppercase", fontSize: 10, letterSpacing: 1.4, color: palette.brand },
  headline: { fontSize: 28, lineHeight: 32, letterSpacing: -0.6, flexShrink: 1 },
  link: { color: palette.accent, fontFamily: fontFamilies.bold },
  pill: { minHeight: 38, paddingHorizontal: 13, borderRadius: radii.pill, justifyContent: "center",
    borderColor: palette.border, borderWidth: 1, backgroundColor: palette.card },
  selected: { backgroundColor: palette.sage, borderColor: "#92AB89" },
  empty: { paddingVertical: 26, alignItems: "center", gap: 10 },
  footer: { paddingHorizontal: 18, paddingVertical: 12, backgroundColor: palette.bg },
});
