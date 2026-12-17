import Feather from "@expo/vector-icons/Feather";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { palette, radii } from "@/constants/theme";

export function AuthNotice({ error, message }: { error?: string; message?: string }) {
  if (!error && !message) return null;
  const color = error ? palette.danger : palette.brand;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{
      flexDirection: "row", alignItems: "center", padding: 12, gap: 10,
      borderRadius: radii.control, backgroundColor: error ? palette.dangerSoft : palette.sage,
    }}>
      <Feather name={error ? "alert-circle" : "check-circle"} color={color} size={17} />
      <AppText variant="label" style={{ color, flex: 1 }}>{error || message}</AppText>
    </View>
  );
}
