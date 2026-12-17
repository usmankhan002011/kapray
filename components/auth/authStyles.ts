import { StyleSheet } from "react-native";
import { palette, radii } from "@/constants/theme";
import { fontFamilies } from "@/constants/typography";

export const authStyles = StyleSheet.create({
  arch: {
    width: "100%", backgroundColor: palette.neutral,
    borderRadius: radii.card, borderTopLeftRadius: 66, borderTopRightRadius: 66,
  },
  embroidery: { aspectRatio: 1.5, borderTopLeftRadius: 112, borderTopRightRadius: 112 },
  tagline: { fontFamily: fontFamilies.bold, fontSize: 9, letterSpacing: 2, textAlign: "center", color: palette.brand },
  headline: { fontSize: 35, lineHeight: 39, textAlign: "center", letterSpacing: -0.7 },
  mail: { alignSelf: "center", padding: 18, borderRadius: radii.pill, backgroundColor: palette.sage },
  back: {
    position: "absolute", width: 44, height: 44, backgroundColor: palette.neutral,
    alignItems: "center", justifyContent: "center", borderRadius: radii.pill,
  },
  tabs: { flexDirection: "row", gap: 22, borderBottomWidth: 1, borderColor: palette.borderSoft },
  tab: { minHeight: 46, justifyContent: "center", borderBottomWidth: 2, borderColor: "transparent" },
  selected: { borderColor: palette.accent },
  link: { color: palette.accent, fontFamily: fontFamilies.semiBold },
});
