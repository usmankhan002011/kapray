import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Modal, ScrollView, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppButton } from "@/components/ui/AppButton";
import { AppText } from "@/components/ui/AppText";
import { budgets, occasions, shop, tones } from "@/constants/shop";
import { palette, ui } from "@/constants/theme";
import { setCostRange, setOccasion, setTone } from "@/store/filtersSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ShopIcon } from "./ShopIcon";

const steps = [
  { name: "The occasion", question: "What are we dressing for?", hint: "Start with the moments you have in mind." },
  { name: "The palette", question: "Which shades feel like you?", hint: "Go with your mood. You can always change it." },
  { name: "The budget", question: "A little about your budget.", hint: "Choose a maximum price per piece or metre." },
];
const icons = ["star", "sun", "gift", "scissors"] as const;
const swatches = ["#E8E6DC", "#E6B8B7", "#B6C6A9", "#EEE2BE"];
const hints = [["A little of everything", "Easy favourites", "Dinners & celebrations", "Something of your own"],
  ["Open to inspiration", "Soft & rosy", "Fresh & understated", "Warm & timeless"]];

export function StyleFinder({ onClose, onApply }: { onClose: () => void; onApply: () => void }) {
  const dispatch = useAppDispatch();
  const filters = useAppSelector(s => s.filters);
  const [step, setStep] = useState(0);
  const [choices, setChoices] = useState([occasions.indexOf(filters.occasion), tones.indexOf(filters.tone),
    budgets.findIndex(n => n === filters.maxCostPkr)]);
  const current = steps[step];
  const options = step === 0 ? ["Surprise me", ...occasions.slice(1)] : step === 1 ? tones :
    budgets.map(n => n ? `Up to Rs. ${n.toLocaleString("en-US")}` : "Show me everything");
  function back() {
    if (step) setStep(step - 1);
    else onClose();
  }
  function next() {
    if (step < 2) return setStep(step + 1);
    dispatch(setOccasion(occasions[choices[0]]));
    dispatch(setTone(tones[choices[1]]));
    dispatch(setCostRange({ minCostPkr: null, maxCostPkr: budgets[choices[2]] }));
    onApply();
  }

  return (
    <Modal animationType="slide" onRequestClose={back}>
      <SafeAreaView style={ui.screen}>
        <ScrollView contentContainerStyle={[ui.page, { gap: 22 }]}>
          <View style={shop.between}>
            <ShopIcon name="arrow-left" label="Back" onPress={back} />
            <AppText variant="button">Find your style</AppText>
            <ShopIcon name="x" label="Close" onPress={onClose} />
          </View>
          <View style={shop.row}>
            {steps.map((s, i) => <View key={s.name} style={{ flex: 1, height: 4, borderRadius: 4,
              backgroundColor: i <= step ? "#92AB89" : palette.borderSoft }} />)}
          </View>
          <View style={{ gap: 10 }}>
            <AppText variant="caption" style={shop.eyebrow}>{current.name} · {step + 1} / 3</AppText>
            <AppText variant="heading" style={{ maxWidth: 295 }} accessibilityRole="header">{current.question}</AppText>
            <AppText variant="label" style={ui.muted}>{current.hint}</AppText>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 }}>
            {options.map((label, i) => {
              const selected = i === choices[step];
              return (
                <Pressable key={label} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: selected }}
                  onPress={() => setChoices(choices.map((v, n) => n === step ? i : v))}
                  style={[ui.card, { width: step === 2 ? "100%" : "48%", gap: 8, padding: 13 }, selected && shop.selected]}>
                  {step === 0 && <Feather name={icons[i]} size={20} color={palette.brand} />}
                  {step === 1 && <View style={{ backgroundColor: swatches[i], width: 30, height: 30, borderRadius: 15 }} />}
                  <AppText variant="label">{label}</AppText>
                  {step < 2 && <AppText variant="caption" style={ui.muted}>{hints[step][i]}</AppText>}
                  {selected && <View style={{ position: "absolute", right: 10, top: 12 }}>
                    <Feather name="check" size={16} color={palette.brand} />
                  </View>}
                </Pressable>
              );
            })}
          </View>
          <AppButton arrow label={step === 2 ? "Show my matches" : "Next"} disabled={choices[step] < 0} onPress={next} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
