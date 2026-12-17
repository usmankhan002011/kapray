import Feather from "@expo/vector-icons/Feather";
import type { ComponentProps } from "react";
import { Pressable } from "react-native";
import { palette, radii } from "@/constants/theme";

type Props = { name: ComponentProps<typeof Feather>["name"]; label: string; onPress: () => void; active?: boolean };

export function ShopIcon({ name, label, onPress, active }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({
        width: 44, height: 44, alignItems: "center", justifyContent: "center",
        borderRadius: radii.control, backgroundColor: active ? palette.sage : palette.neutral,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Feather name={name} size={18} color={active ? palette.brand : palette.text} />
    </Pressable>
  );
}
