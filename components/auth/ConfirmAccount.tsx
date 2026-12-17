import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { confirmRegistration, resendRegistrationCode } from "@/services/auth/auth";
import { AppButton } from "@/components/ui/AppButton";
import { AppField } from "@/components/ui/AppField";
import { AppText } from "@/components/ui/AppText";
import { KaprayBrand } from "@/components/ui/KaprayBrand";
import { palette, ui } from "@/constants/theme";
import { authMessage, emailCodeField } from "@/utils/auth/credentials";
import { AuthNotice } from "./AuthNotice";
import { authStyles as styles } from "./authStyles";

export default function ConfirmAccount({ email, onBack }: { email: string; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<"resend" | "confirm" | null>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const busy = pending !== null;

  async function submit(resend: boolean) {
    if (busy) return;
    setPending(resend ? "resend" : "confirm");
    setError("");
    try {
      if (resend) {
        await resendRegistrationCode(email);
        setCode("");
        setSent(true);
      } else {
        await confirmRegistration(email, code);
      }
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setPending(null);
    }
  }

  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.page, { justifyContent: "center" }]}
      automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <KaprayBrand />
      <View style={styles.mail}><Feather name="mail" color={palette.brand} size={26} /></View>
      <AppText variant="heading" style={ui.center} accessibilityRole="header">Check your email</AppText>
      <AppText variant="label" style={[ui.muted, ui.center]}>
        Enter the 8-digit code sent to{"\n"}<AppText variant="label">{email}</AppText>
      </AppText>
      <AppField {...emailCodeField} label="Email code" value={code} editable={!busy}
        onChangeText={(value) => { setCode(value); setError(""); setSent(false); }} />
      <AuthNotice error={error} message={sent ? "Another code is on its way. Use the latest email." : ""} />
      <AppButton label="Confirm account" arrow disabled={code.length !== 8 || pending === "resend"}
        loading={pending === "confirm"} onPress={() => submit(false)} />
      <AppButton variant="secondary" label="Send another code" disabled={pending === "confirm"}
        loading={pending === "resend"} onPress={() => submit(true)} />
      <AppButton variant="link" label="Change email" disabled={busy} onPress={onBack} />
    </ScrollView>
  );
}
