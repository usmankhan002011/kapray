import {
  DMSerifDisplay_400Regular,
  DMSerifDisplay_400Regular_Italic,
} from "@expo-google-fonts/dm-serif-display";
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from "@expo-google-fonts/manrope";
import { StyleSheet, type TextStyle } from "react-native";

export const fontFamilies = {
  display: "DMSerifDisplay_400Regular",
  displayItalic: "DMSerifDisplay_400Regular_Italic",
  regular: "Manrope_400Regular",
  medium: "Manrope_500Medium",
  semiBold: "Manrope_600SemiBold",
  bold: "Manrope_700Bold",
} as const;

export const appFonts = {
  [fontFamilies.display]: DMSerifDisplay_400Regular,
  [fontFamilies.displayItalic]: DMSerifDisplay_400Regular_Italic,
  [fontFamilies.regular]: Manrope_400Regular,
  [fontFamilies.medium]: Manrope_500Medium,
  [fontFamilies.semiBold]: Manrope_600SemiBold,
  [fontFamilies.bold]: Manrope_700Bold,
};

// Each font file already contains its weight/style; avoid synthetic bold/italic.
export const baseTextStyle: TextStyle = {
  fontWeight: "normal",
  fontStyle: "normal",
  letterSpacing: 0,
};

export const typography = StyleSheet.create({
  display: {
    fontFamily: fontFamilies.display,
    fontSize: 40,
    lineHeight: 48,
  },
  heading: {
    fontFamily: fontFamilies.display,
    fontSize: 32,
    lineHeight: 40,
  },
  subheading: {
    fontFamily: fontFamilies.display,
    fontSize: 24,
    lineHeight: 32,
  },
  body: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  emphasis: {
    fontFamily: fontFamilies.bold,
    fontSize: 16,
    lineHeight: 24,
  },
  label: {
    fontFamily: fontFamilies.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
  caption: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  accent: {
    fontFamily: fontFamilies.displayItalic,
    fontSize: 32,
    lineHeight: 40,
  },
});

export type AppTextVariant = keyof typeof typography;

export const appInputFontFamily = fontFamilies.regular;

// Keep input font metrics separate from control sizes and multiline layouts.
export const appInputTextStyle: TextStyle = {
  ...baseTextStyle,
  fontFamily: appInputFontFamily,
  includeFontPadding: false,
};
