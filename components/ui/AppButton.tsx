import Feather from "@expo/vector-icons/Feather";
import { Pressable, StyleSheet } from "react-native";
import { palette, ui } from "@/constants/theme";
import { fontFamilies } from "@/constants/typography";
import { AppLoading } from "./AppLoading";
import { AppText } from "./AppText";

type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "link";
  prompt?: string;
  arrow?: boolean;
  loading?: boolean;
  disabled?: boolean;
};

export function AppButton({ label, onPress, variant = "primary", prompt, arrow, loading, disabled }: Props) {
  const blocked = !!(disabled || loading);
  const link = variant === "link";
  const color = variant === "primary" ? palette.card : link ? palette.accent : palette.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ busy: !!loading, disabled: blocked }} disabled={blocked} onPress={onPress}
      style={({ pressed }) => [ui.control, styles.base, styles[variant], (pressed || disabled) && styles.dim]}>
      {loading ? <AppLoading color={color} /> : (
        <>
          <AppText variant={link ? "caption" : "label"} style={[styles.text, { color }]}>
            {prompt && <AppText variant="caption" style={{ color: palette.muted }}>{prompt} </AppText>}
            {label}
          </AppText>
          {arrow && <Feather name="arrow-right" size={16} color={color} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    paddingHorizontal: 12,
  },
  primary: ui.primary,
  secondary: { backgroundColor: palette.card, borderColor: palette.border, borderWidth: 1 },
  link: { minHeight: 44, paddingVertical: 6 },
  text: { fontFamily: fontFamilies.bold, textAlign: "center", flexShrink: 1 },
  dim: { opacity: 0.6 },
});
