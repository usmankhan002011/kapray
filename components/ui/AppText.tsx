import { forwardRef } from "react";
import { Text, type TextInstance, type TextProps } from "react-native";

import { palette } from "@/constants/theme";
import {
  baseTextStyle,
  typography,
  type AppTextVariant,
} from "@/constants/typography";

export type AppTextProps = TextProps & {
  variant?: AppTextVariant;
};

export const AppText = forwardRef<TextInstance, AppTextProps>(function AppText(
  { variant = "body", style, ...props },
  ref,
) {
  return (
    <Text
      ref={ref}
      style={[{ color: palette.text }, baseTextStyle, typography[variant], style]}
      {...props}
    />
  );
});
