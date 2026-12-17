import Feather from "@expo/vector-icons/Feather";
import { Pressable, View } from "react-native";
import { AppTextInput } from "@/components/ui/AppTextInput";
import { palette, radii } from "@/constants/theme";

type Props = { value: string; onChange: (text: string) => void; placeholder: string };

export function ShopSearch({ value, onChange, placeholder }: Props) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 9, paddingHorizontal: 12,
      borderWidth: 1, borderRadius: radii.control, borderColor: palette.border, backgroundColor: palette.card }}>
      <Feather name="search" color={palette.muted} size={16} />
      <AppTextInput value={value} onChangeText={onChange} autoCapitalize="none" returnKeyType="search"
        autoCorrect={false} accessibilityLabel={placeholder} placeholder={placeholder}
        placeholderTextColor={palette.placeholder} style={{ flex: 1, fontSize: 13, height: 44, color: palette.text }} />
      {!!value && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}
        onPress={() => onChange("")}><Feather name="x" color={palette.text} size={16} /></Pressable>}
    </View>
  );
}
