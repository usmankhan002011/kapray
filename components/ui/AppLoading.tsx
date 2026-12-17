import { ActivityIndicator, View } from "react-native";
import { palette, ui } from "@/constants/theme";
import { AppText } from "./AppText";

export function AppLoading({ label, color = palette.accent }: { label?: string; color?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
      accessible accessibilityRole="progressbar" accessibilityLabel={label ?? "Loading"}>
      <ActivityIndicator color={color} />
      {label && <AppText variant="label" style={ui.muted}>{label}</AppText>}
    </View>
  );
}
