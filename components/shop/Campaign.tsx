import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { shop } from "@/constants/shop";
import { palette, radii } from "@/constants/theme";
import { setOccasion } from "@/store/filtersSlice";
import { useAppDispatch } from "@/store/hooks";

const edits = [
  { image: require("@/assets/branding/blush.jpg"), colour: palette.blush, category: "Everyday",
    kicker: "A fresh kind of everyday", title: "Soft colours.\nFresh starts.", copy: "Easy pieces for wherever the day takes you." },
  { image: require("@/assets/branding/ivory.jpg"), colour: palette.sage, category: "Festive",
    kicker: "The occasion edit", title: "A little\ncelebration.", copy: "Thoughtful details for days worth dressing up for." },
] as const;

export function Campaign() {
  const dispatch = useAppDispatch();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(0);
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ gap: 5 }}>
      <ScrollView key={width} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={e => setActive(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {width > 0 && edits.map(edit => (
          <Pressable key={edit.category} accessibilityRole="button" accessibilityLabel={`Shop ${edit.category}`}
            onPress={() => dispatch(setOccasion(edit.category))}
            style={{ width, flexDirection: "row", borderRadius: radii.card, overflow: "hidden", backgroundColor: edit.colour }}>
            <View style={{ width: "52%", gap: 10, justifyContent: "center", paddingVertical: 20, paddingHorizontal: width < 320 ? 12 : 16 }}>
              <AppText variant="caption" style={[shop.eyebrow, { color: palette.accent, fontSize: 8, letterSpacing: 0.7, lineHeight: 14 }]}>{edit.kicker}</AppText>
              <AppText variant="subheading" style={{ fontSize: Math.min(28, width * 0.065), lineHeight: Math.min(32, width * 0.074), letterSpacing: -0.45 }}>{edit.title}</AppText>
              <AppText variant="caption">{edit.copy}</AppText>
              <View style={[shop.row, { marginTop: 8 }]}>
                <AppText variant="caption" style={shop.link}>Shop the edit</AppText>
                <Feather name="arrow-right" size={15} color={palette.accent} />
              </View>
            </View>
            <Image source={edit.image} style={{ width: "48%", height: "100%", position: "absolute", right: 0 }} />
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: "row", alignSelf: "center", gap: 12 }}>
        {edits.map((edit, i) => <View key={edit.category} style={{ height: 5, borderRadius: 8,
          width: active === i ? 20 : 6, backgroundColor: active === i ? palette.accent : palette.border }} />)}
      </View>
    </View>
  );
}
