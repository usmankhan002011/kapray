import type { ReactNode } from "react";
import { Modal, ScrollView, View } from "react-native";
import { palette, ui } from "@/constants/theme";
import { AppButton } from "./AppButton";
import { AppText } from "./AppText";

type Props = { title: string; onClose: () => void; busy?: boolean; children: ReactNode };

export function AppModal({ title, onClose, busy, children }: Props) {
  return (
    <Modal transparent animationType="fade" onRequestClose={() => { if (!busy) onClose(); }}>
      <ScrollView style={{ backgroundColor: palette.overlayDark }} automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page, { justifyContent: "center" }]}>
        <View style={ui.card} accessibilityViewIsModal>
          <AppText variant="subheading" accessibilityRole="header">{title}</AppText>
          {children}
          <AppButton variant="link" label="Cancel" onPress={onClose} disabled={busy} />
        </View>
      </ScrollView>
    </Modal>
  );
}
