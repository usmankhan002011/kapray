import { forwardRef } from "react";
import { Text, type TextProps } from "react-native";

import {
  baseTextStyle,
  typography,
  type AppTextVariant,
} from "@/constants/typography";

export type AppTextProps = TextProps & {
  variant?: AppTextVariant;
};

export const AppText = forwardRef<Text, AppTextProps>(function AppText(
  { variant = "body", style, ...props },
  ref,
) {
  return (
    <Text
      ref={ref}
      style={[baseTextStyle, typography[variant], style]}
      {...props}
    />
  );
});
