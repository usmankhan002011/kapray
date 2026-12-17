import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable } from "react-native";
import { palette, radii } from "@/constants/theme";
import { toggleFavourite, useFavourites } from "@/hooks/useFavourites";

export function SaveButton({ id, title }: { id: number; title?: string | null }) {
  const saved = useFavourites().has(id);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: saved }} hitSlop={5}
      accessibilityLabel={`${saved ? "Unsave" : "Save"} ${title || "product"}`}
      onPress={() => toggleFavourite(id)}
      style={{ width: 36, height: 36, borderRadius: radii.pill, alignItems: "center",
        justifyContent: "center", backgroundColor: palette.bg }}>
      <Ionicons name={saved ? "heart" : "heart-outline"} size={19} color={saved ? palette.accent : palette.text} />
    </Pressable>
  );
}
