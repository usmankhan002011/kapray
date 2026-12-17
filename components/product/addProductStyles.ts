import { Platform, StyleSheet, type TextStyle } from "react-native";
import { radii as apRadii, screenColors as apColors, ui } from "@/constants/theme";
import { appInputTextStyle, fontFamilies, typography } from "@/constants/typography";

export const apFontFamily = Platform.select({
  ios: "System",
  android: "sans-serif",
  default: "System",
});

export { apColors, apRadii };

export const apSpacing = {
  pagePad: 16,
  blockGap: 12
};

export const apInputTextStyle: TextStyle = {
  ...appInputTextStyle,
  textAlignVertical: "center"
};

export const apStyles = StyleSheet.create({
  screen: ui.screen,

  content: {
    flexGrow: 1,
    paddingHorizontal: apSpacing.pagePad,
    paddingTop: apSpacing.pagePad,
    paddingBottom: 24,
    backgroundColor: apColors.bg
  },

  contentWithFooter: {
    paddingBottom: 116
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },

  progressWrap: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 3
  },

  progressPill: {
    flexShrink: 1,
    minHeight: 23,
    paddingHorizontal: 4,
    paddingVertical: 4,
    borderRadius: apRadii.pill,
    borderWidth: 1,
    borderColor: apColors.border,
    backgroundColor: apColors.white,
    alignItems: "center",
    justifyContent: "center"
  },

  progressPillOn: {
    minHeight: 27,
    paddingHorizontal: 7
  },

  progressTextOn: {
    color: apColors.blue,
    fontSize: 11,
    fontFamily: fontFamilies.bold
  },

  progressText: {
    fontFamily: fontFamilies.bold,
    fontSize: 9,
    color: apColors.muted,
    letterSpacing: 0
  },

  card: { ...ui.card, gap: 0, marginTop: 14, marginBottom: apSpacing.blockGap },
  title: { ...typography.subheading, color: apColors.text },
  sectionTitle: { ...typography.emphasis, color: apColors.text },
  subtitle: { ...typography.label, color: apColors.muted, marginTop: 6 },

  label: {
    fontSize: 13,
    fontFamily: fontFamilies.bold,
    color: apColors.text,
    letterSpacing: 0
  },

  metaHint: {
    marginTop: 10,
    color: apColors.muted,
    fontSize: 13,
    fontFamily: fontFamilies.medium,
    lineHeight: 18
  },

  input: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: apColors.borderSoft,
    borderRadius: apRadii.control,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    ...apInputTextStyle,
    color: apColors.text,
    backgroundColor: apColors.white
  },

  fieldBlock: {
    marginTop: 14
  },

  helperText: {
    marginTop: 6,
    color: apColors.subText,
    fontSize: 12,
    fontFamily: fontFamilies.medium,
    lineHeight: 16
  },

  linkBtn: {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: apRadii.control,
    backgroundColor: apColors.blueSoft,
    borderWidth: 1,
    borderColor: apColors.blueBorder,
    alignItems: "center",
    justifyContent: "center"
  },

  linkText: {
    color: apColors.blue,
    fontFamily: fontFamilies.bold,
    fontSize: 14
  },

  warn: {
    marginTop: 10,
    color: apColors.muted,
    fontSize: 13,
    fontFamily: fontFamilies.medium,
    lineHeight: 18
  },

  btnStack: {
    marginTop: 14,
    gap: 10
  },

  primaryBtn: { ...ui.control, ...ui.primary, marginTop: 14 },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryText: { ...typography.label, fontFamily: fontFamilies.bold, color: apColors.white },
  secondaryBtn: {
    ...ui.control, paddingHorizontal: 14, backgroundColor: apColors.blueSoft,
    borderWidth: 1, borderColor: apColors.blueBorder,
  },
  secondaryText: { ...typography.label, fontFamily: fontFamilies.bold, color: apColors.blue },

  dangerBtn: {
    minHeight: 48,
    borderRadius: apRadii.control,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: apColors.white,
    borderWidth: 1,
    borderColor: apColors.border,
    alignItems: "center",
    justifyContent: "center"
  },
  dangerText: {
    color: apColors.danger,
    fontFamily: fontFamilies.bold,
    fontSize: 14
  },

  loadingRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  loadingText: {
    color: apColors.muted,
    fontFamily: fontFamilies.semiBold,
    fontSize: 13
  },

  segmentRow: {
    flexDirection: "column",
    gap: 10,
    marginTop: 12
  },

  subChoicePanel: {
    marginTop: -2,
    marginBottom: 2,
    marginLeft: 10,
    paddingLeft: 12,
    paddingVertical: 12,
    paddingRight: 10,
    borderLeftWidth: 2,
    borderLeftColor: apColors.blue,
    borderRadius: apRadii.card,
    backgroundColor: apColors.blueSoft
  },

  subChoiceStack: {
    gap: 10,
    marginTop: 10
  },

  segment: {
    borderWidth: 1,
    borderColor: apColors.border,
    borderRadius: apRadii.control,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: apColors.white
  },

  segmentOn: {
    backgroundColor: apColors.blueSoft,
    borderColor: apColors.blue
  },

  segmentDisabled: { opacity: 0.6 },

  segmentText: {
    color: apColors.text,
    fontFamily: fontFamilies.bold,
    fontSize: 14
  },

  segmentTextOn: { color: apColors.blue },

  segmentTextDisabled: { color: apColors.text },

  footer: {
    borderTopWidth: 1,
    borderTopColor: apColors.border,
    backgroundColor: apColors.bg,
    paddingHorizontal: apSpacing.pagePad,
    paddingTop: 10,
    paddingBottom: 16
  },

  footerKeyboardVisible: {
    paddingBottom: 34
  },

  footerHint: {
    marginBottom: 8,
    color: apColors.muted,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: fontFamilies.semiBold
  },

  footerHintWarn: {
    color: apColors.warning
  },

  iconTextRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },

  iconBtn: {
    minHeight: 40,
    minWidth: 40,
    borderRadius: apRadii.control,
    backgroundColor: apColors.blueSoft,
    borderWidth: 1,
    borderColor: apColors.blueBorder,
    alignItems: "center",
    justifyContent: "center"
  },

  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10
  },

  sizeChip: {
    minHeight: 40,
    minWidth: 58,
    paddingHorizontal: 12,
    borderRadius: apRadii.control,
    borderWidth: 1,
    borderColor: apColors.border,
    backgroundColor: apColors.white,
    alignItems: "center",
    justifyContent: "center"
  },

  sizeChipOn: {
    borderColor: apColors.blue,
    backgroundColor: apColors.blueSoft
  },

  sizeChipText: {
    fontSize: 13,
    fontFamily: fontFamilies.bold,
    color: apColors.text
  },

  sizeChipTextOn: {
    color: apColors.blue
  },

  notice: {
    marginTop: 12,
    borderRadius: apRadii.card,
    borderWidth: 1,
    borderColor: apColors.blueBorder,
    backgroundColor: apColors.blueSoft,
    padding: 12
  },

  noticeWarning: {
    borderColor: apColors.warningBorder,
    backgroundColor: apColors.warningSoft
  },

  noticeSuccess: {
    borderColor: apColors.successBorder,
    backgroundColor: apColors.successSoft
  },

  noticeTitle: {
    color: apColors.text,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.bold
  },

  noticeText: {
    marginTop: 4,
    color: apColors.subText,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.medium
  },

  choiceDescription: {
    marginTop: 4,
    color: apColors.subText,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: fontFamilies.medium
  },

  pressed: { opacity: 0.82 }
});
