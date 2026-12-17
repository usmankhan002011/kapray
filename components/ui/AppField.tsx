import Feather from "@expo/vector-icons/Feather";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { palette, radii } from "@/constants/theme";
import { fontFamilies } from "@/constants/typography";
import { AppText } from "./AppText";
import { AppTextInput, type AppTextInputProps } from "./AppTextInput";

type Props = AppTextInputProps & { label: string; error?: string; action?: ReactNode };

export function AppField({ label, error, action, secureTextEntry, onBlur, onFocus, style, ...props }: Props) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const disabled = props.editable === false;
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.row}>
        <AppText variant="caption" style={styles.label}>{label}</AppText>
        {action}
      </View>
      <View style={[styles.row, styles.box, disabled && styles.disabled,
        focused && styles.focused, !!error && styles.invalid]}>
        <AppTextInput accessibilityLabel={label} placeholderTextColor={palette.placeholder}
          selectionColor={palette.accent} autoCapitalize={secureTextEntry ? "none" : undefined}
          {...props} style={[styles.input, style]} secureTextEntry={!!secureTextEntry && !visible}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }} />
        {secureTextEntry && (
          <Pressable style={styles.eye} onPress={() => setVisible(!visible)} disabled={disabled}
            accessibilityRole="button" accessibilityLabel={visible ? "Hide password" : "Show password"}>
            <Feather name={visible ? "eye-off" : "eye"} size={17} color={palette.muted} />
          </Pressable>
        )}
      </View>
      {!!error && <AppText variant="caption" accessibilityRole="alert" style={{ color: palette.danger }}>{error}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  label: { flex: 1, fontFamily: fontFamilies.bold },
  box: { borderWidth: 1, borderColor: palette.border, borderRadius: radii.control, backgroundColor: palette.card },
  focused: { borderColor: palette.accent },
  invalid: { borderColor: palette.danger },
  disabled: { backgroundColor: palette.neutral },
  input: { flex: 1, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, color: palette.text, fontSize: 15 },
  eye: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
