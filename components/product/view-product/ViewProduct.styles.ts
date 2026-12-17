import { palette } from "@/constants/theme";
import { fontFamilies } from "@/constants/typography";
import { StyleSheet } from "react-native";
import {
  apColors,
  apRadii,
} from "@/components/product/addProductStyles";

export const stylesVars = apColors;

export function makeViewProductStyles(width: number, FOOTER_H: number) {
  const styles = StyleSheet.create({
    content: {
      padding: 16,
      backgroundColor: stylesVars.bg,
    },

    title: {
      fontFamily: fontFamilies.bold,
      fontSize: 18,
      color: stylesVars.text,
      letterSpacing: 0,
    },

    linkBtn: {
      minHeight: 40,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: apRadii.control,
      backgroundColor: stylesVars.blueSoft,
      borderWidth: 1,
      borderColor: stylesVars.blueBorder,
      alignItems: "center",
      justifyContent: "center",
    },

    linkBtnInline: {
      marginTop: 10,
      alignSelf: "flex-start",
      minHeight: 40,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: apRadii.control,
      backgroundColor: stylesVars.blueSoft,
      borderWidth: 1,
      borderColor: stylesVars.blueBorder,
      alignItems: "center",
      justifyContent: "center",
    },

    linkText: {
      fontFamily: fontFamilies.bold,
      color: stylesVars.blue,
      fontSize: 13,
      letterSpacing: 0,
    },

    card: {
      marginTop: 12,
      borderRadius: apRadii.card,
      borderWidth: 1,
      borderColor: stylesVars.border,
      backgroundColor: stylesVars.cardBg,
      padding: 14,
    },

    sectionTitle: {
      fontFamily: fontFamilies.bold,
      fontSize: 14,
      color: stylesVars.text,
      marginBottom: 2,
      letterSpacing: 0,
    },

    meta: {
      marginTop: 6,
      fontFamily: fontFamilies.medium,
      fontSize: 13,
      lineHeight: 18,
      color: stylesVars.mutedText,
      letterSpacing: 0,
    },

    compactBlock: {
      marginTop: 12,
      borderRadius: apRadii.card,
      borderWidth: 1,
      borderColor: stylesVars.border,
      backgroundColor: stylesVars.cardBg,
      padding: 14,
    },

    summaryGrid: {
      marginTop: 12,
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },

    summaryItem: {
      flexGrow: 1,
      flexBasis: "47%",
      minHeight: 58,
      borderRadius: apRadii.control,
      borderWidth: 1,
      borderColor: stylesVars.borderSoft,
      backgroundColor: stylesVars.bg,
      paddingHorizontal: 10,
      paddingVertical: 8,
      justifyContent: "center",
    },

    summaryLabel: {
      fontFamily: fontFamilies.bold,
      color: stylesVars.mutedText,
      fontSize: 12,
      lineHeight: 16,
      letterSpacing: 0,
    },

    summaryValue: {
      marginTop: 3,
      fontFamily: fontFamilies.bold,
      color: stylesVars.text,
      fontSize: 13,
      lineHeight: 18,
      letterSpacing: 0,
    },

    summaryNote: {
      marginTop: 10,
      fontFamily: fontFamilies.semiBold,
      color: stylesVars.mutedText,
      fontSize: 12,
      lineHeight: 17,
      letterSpacing: 0,
    },

    metaLine: {
      marginTop: 6,
      fontFamily: fontFamilies.semiBold,
      fontSize: 13,
      lineHeight: 18,
      color: stylesVars.text,
      letterSpacing: 0,
    },

    label: {
      fontFamily: fontFamilies.semiBold,
      fontSize: 14,
      color: stylesVars.mutedText,
      letterSpacing: 0,
    },

    dataRow: {
      marginTop: 8,
      gap: 3,
    },

    dataLabel: {
      fontFamily: fontFamilies.bold,
      fontSize: 13,
      lineHeight: 18,
      color: stylesVars.blue,
      letterSpacing: 0,
    },

    dataValue: {
      fontFamily: fontFamilies.semiBold,
      fontSize: 14,
      lineHeight: 19,
      color: stylesVars.text,
      letterSpacing: 0,
    },

    dataGroup: {
      marginTop: 10,
      borderTopWidth: 1,
      borderTopColor: stylesVars.borderSoft,
      paddingTop: 10,
      gap: 8,
    },

    // Legacy-style horizontal media row used by Images and Videos cards.
    hRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingTop: 10,
      paddingRight: 2,
      paddingBottom: 2,
    },

    imageHeroWrap: {
      marginTop: 12, width: "100%", height: Math.min(470, width * 0.92),
      borderRadius: apRadii.card, overflow: "hidden", backgroundColor: palette.neutral,
    },
    imageHero: { width: "100%", height: "100%", resizeMode: "contain" },

    imageHeroCount: {
      position: "absolute",
      right: 10,
      bottom: 10,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: apRadii.pill,
      backgroundColor: "rgba(0,0,0,0.45)",
    },

    thumbWrap: {
      width: 88,
      height: 88,
      borderRadius: apRadii.control,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: stylesVars.border,
      backgroundColor: stylesVars.cardBg,
    },

    thumbOn: {
      borderColor: stylesVars.blue,
      borderWidth: 2,
    },

    videoThumbOn: {
      borderColor: stylesVars.blue,
      borderWidth: 2,
    },

    thumb: {
      width: "100%",
      height: "100%",
      resizeMode: "cover",
      backgroundColor: "#F1F5F9",
    },

    videoPage: {
      paddingTop: 10,
      paddingRight: 10,
    },

    videoBox: {
      height: 230,
      borderRadius: apRadii.card,
      overflow: "hidden",
      backgroundColor: stylesVars.black,
      borderWidth: 1,
      borderColor: stylesVars.border,
    },

    video: {
      width: "100%",
      height: "100%",
      backgroundColor: stylesVars.black,
    },

    videoPagerCover: {
      width: "100%",
      height: "100%",
      resizeMode: "cover",
      backgroundColor: stylesVars.black,
    },

    videoPlaceholder: {
      width: "100%",
      height: "100%",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: stylesVars.blueSoft,
      paddingHorizontal: 6,
    },

    videoPlaceholderLarge: {
      width: "100%",
      height: "100%",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: stylesVars.blueSoft,
      paddingHorizontal: 12,
    },

    videoPlaceholderText: {
      fontFamily: fontFamilies.bold,
      color: stylesVars.blue,
      fontSize: 11,
      textAlign: "center",
      letterSpacing: 0,
    },

    playBadge: {
      position: "absolute",
      right: 6,
      bottom: 6,
      width: 26,
      height: 26,
      borderRadius: apRadii.pill,
      backgroundColor: stylesVars.overlayDark,
      alignItems: "center",
      justifyContent: "center",
    },

    playBadgeText: {
      fontFamily: fontFamilies.bold,
      color: stylesVars.white,
      fontSize: 11,
      letterSpacing: 0,
    },

    specTitle: {
      marginTop: 8,
      fontFamily: fontFamilies.semiBold,
      fontSize: 13,
      color: stylesVars.text,
      letterSpacing: 0,
    },

    specRow: {
      marginTop: 8,
    },

    specLabel: {
      fontFamily: fontFamilies.bold,
      fontSize: 13,
      color: stylesVars.mutedText,
      letterSpacing: 0,
    },

    specValue: {
      marginTop: 3,
      fontFamily: fontFamilies.semiBold,
      fontSize: 13,
      lineHeight: 18,
      color: stylesVars.text,
      letterSpacing: 0,
    },

    specPlainValue: {
      marginTop: 4,
    },

    moreDescText: {
      marginTop: 6,
      fontFamily: fontFamilies.semiBold,
      fontSize: 14,
      color: stylesVars.text,
      lineHeight: 19,
      letterSpacing: 0,
    },

    footer: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: FOOTER_H,
      paddingHorizontal: 14,
      paddingTop: 12,
      paddingBottom: 18,
      backgroundColor: stylesVars.cardBg,
      borderTopWidth: 1,
      borderTopColor: stylesVars.border,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      shadowColor: stylesVars.black,
      shadowOffset: { width: 0, height: -3 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 10,
    },

    viewerContainer: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.95)",
      justifyContent: "center",
    },

    viewerImage: {
      width,
      height: "100%",
      resizeMode: "contain",
    },

    closeButton: {
      position: "absolute",
      top: 40,
      right: 20,
      width: 44,
      height: 44,
      borderRadius: apRadii.pill,
      backgroundColor: stylesVars.overlaySoft,
      alignItems: "center",
      justifyContent: "center",
    },

    closeText: {
      fontFamily: fontFamilies.bold,
      color: stylesVars.white,
      fontSize: 20,
      letterSpacing: 0,
    },

    indexCaption: {
      position: "absolute",
      bottom: 34,
      alignSelf: "center",
      backgroundColor: stylesVars.overlaySoft,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: apRadii.pill,
    },

    indexText: {
      fontFamily: fontFamilies.bold,
      color: stylesVars.white,
      fontSize: 13,
      letterSpacing: 0,
    },

    pressed: {
      opacity: 0.82,
    },
  });

  return { stylesVars, styles };
}
