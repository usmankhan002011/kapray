import { screenColors } from "@/constants/theme";
import { Dimensions } from "react-native";

export const BUYER_RATING_VALUES = [1, 2, 3, 4, 5] as const;
export const BUYER_PROFILE_SCREEN_WIDTH = Dimensions.get("window").width;

export const BUYER_COLORS = { ...screenColors, overlay: screenColors.overlaySoft };
