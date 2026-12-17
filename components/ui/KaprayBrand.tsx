import { palette, ui } from "@/constants/theme";
import { AppText } from "./AppText";

export function KaprayBrand() {
  return (
    <AppText variant="heading" accessibilityLabel="Kapray"
      style={[ui.center, { color: palette.brand, letterSpacing: -1.5 }]}>
      kapray<AppText variant="heading" style={{ color: palette.rose }}>.</AppText>
    </AppText>
  );
}
