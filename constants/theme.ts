import { StyleSheet } from "react-native";

export const radii = { card: 16, control: 12, pill: 999 };

export const palette = {
  bg: "#FFFEFA",
  card: "#FFFFFF",
  text: "#303A34",
  muted: "#666C64",
  subText: "#505B53",
  placeholder: "#70756E",
  border: "#E3E3D9",
  borderSoft: "#E8E8DF",
  brand: "#3F5946",
  sage: "#EDF3EB",
  accent: "#AD4C5E",
  rose: "#B77581",
  blush: "#FAEEEB",
  neutral: "#F6F5EF",
  danger: "#B42318",
  dangerSoft: "#FEF2F2",
  dangerBorder: "#FECACA",
  success: "#22603A",
  warning: "#A14B09",
  warningSoft: "#FFF7ED",
  overlayDark: "rgba(25,32,27,0.55)",
  overlaySoft: "rgba(255,255,255,0.14)",
} as const;

// Keep existing screen style names while they migrate to the shared controls.
export const screenColors = {
  ...palette,
  pageBg: palette.bg,
  background: palette.bg,
  cardBg: palette.card,
  white: palette.card,
  black: "#000000",
  mutedText: palette.muted,
  blue: palette.accent,
  blueSoft: palette.blush,
  blueBorder: "#E9C9CE",
  blueLabel: palette.text,
  green: palette.success,
  greenText: palette.success,
  greenSoft: palette.sage,
  successSoft: palette.sage,
  successBorder: "#BBD6C4",
  warningBorder: "#FED7AA",
  mediaPlaceholder: palette.neutral,
};

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.bg },
  page: {
    width: "100%", maxWidth: 460, alignSelf: "center",
    flexGrow: 1, padding: 22, gap: 16,
  },
  card: {
    padding: 16, gap: 16, backgroundColor: palette.card,
    borderColor: palette.borderSoft, borderWidth: 1, borderRadius: radii.card,
  },
  control: { minHeight: 48, borderRadius: radii.control, alignItems: "center", justifyContent: "center", paddingVertical: 12 },
  primary: { backgroundColor: palette.accent },
  muted: { color: palette.muted },
  center: { textAlign: "center" },
});

export const Colors = {
  light: {
    text: palette.text,
    background: palette.bg,
    tint: palette.accent,
    icon: palette.muted,
    tabIconDefault: palette.muted,
    tabIconSelected: palette.accent,
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: '#fff',
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: '#fff',
  },
};
