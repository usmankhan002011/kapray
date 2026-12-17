import Feather from "@expo/vector-icons/Feather";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { AppField } from "@/components/ui/AppField";
import { AppText } from "@/components/ui/AppText";
import { KaprayBrand } from "@/components/ui/KaprayBrand";
import { palette, ui } from "@/constants/theme";
import { registerAccount, signInWithEmail, type AccountType } from "@/services/auth/auth";
import { authMessage } from "@/utils/auth/credentials";
import { AuthNotice } from "./AuthNotice";
import { authStyles as styles } from "./authStyles";
import ConfirmAccount from "./ConfirmAccount";
import { ForgotPasswordModal } from "./ForgotPasswordModal";
import { useCredentials } from "./useCredentials";

export function AccountForm({ role, signup = false }: { role: AccountType; signup?: boolean }) {
  const router = useRouter();
  const { redirectTo } = useLocalSearchParams<{ redirectTo?: string }>();
  const fields = useCredentials(signup ? "signup" : "signin");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState("");
  const [reset, setReset] = useState(false);
  const vendor = role === "vendor";
  const nameLabel = vendor ? "Owner name" : "Full name";
  const title = vendor ? (signup ? "Open your shop." : "Welcome back, seller.")
    : signup ? "Create your account." : "Lovely to see you.";

  async function submit() {
    if (loading) return;
    setError("");
    setReset(false);
    if (!fields.validate() || (signup && !name.trim())) return;
    setLoading(true);
    try {
      const { email, password } = fields;
      const result = signup ? await registerAccount(role, name.trim(), email, password)
        : await signInWithEmail(email, password);
      fields.clear();
      if (result.needsConfirmation) setConfirmEmail(email);
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (confirmEmail) return <ConfirmAccount email={confirmEmail} onBack={() => setConfirmEmail("")} />;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.page, signup && { gap: 12, paddingVertical: 16 }]}
      automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <View style={{ justifyContent: "center", minHeight: 44 }}>
        <KaprayBrand />
        <Pressable accessibilityRole="button" accessibilityLabel="Back" style={styles.back} disabled={loading}
          onPress={() => router.canGoBack() ? router.back() : router.replace("/")}>
          <Feather name="arrow-left" size={18} color={palette.text} />
        </Pressable>
      </View>
      <Image source={require("@/assets/branding/collection.jpg")} style={[styles.arch, { height: signup ? 76 : 106 }]} />
      <View style={[styles.tabs, !signup && { marginTop: 12 }]} accessibilityRole="tablist">
        {(["signin", "signup"] as const).map((tab) => {
          const selected = (tab === "signup") === signup;
          return (
            <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected }}
              disabled={selected || loading} style={[styles.tab, selected && styles.selected]}
              onPress={() => router.replace({
                pathname: `/(auth)/${role}/${tab}`,
                params: redirectTo ? { redirectTo } : {},
              })}>
              <AppText variant="label" style={selected ? styles.link : ui.muted}>
                {tab === "signup" ? "Create account" : "Sign in"}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 8, marginBottom: 6 }}>
        <AppText variant="heading" accessibilityRole="header">{title}</AppText>
        <AppText variant="label" style={ui.muted}>
          {vendor ? (signup ? "Create a vendor account, then add your shop details." : "Manage your shop, products and orders.")
            : redirectTo === "checkout" ? "Continue to checkout and review your order."
            : signup ? "Save your favourites and track your orders." : "Your favourites and little discoveries are waiting."}
        </AppText>
      </View>
      {reset && <AuthNotice message="Password changed. Sign in with your new password." />}
      {signup && <AppField label={nameLabel} placeholder="Your name" autoCapitalize="words" autoComplete="name"
        value={name} onChangeText={setName} editable={!loading}
        error={fields.attempted && !name.trim() ? "Enter your name." : ""} />}
      <AppField {...fields.emailField} editable={!loading} />
      <AppField {...fields.passwordField} editable={!loading} onSubmitEditing={signup ? undefined : submit}
        action={!signup && (
          <Pressable accessibilityRole="button" accessibilityLabel="Forgot password" hitSlop={10}
            disabled={loading} onPress={() => { setError(""); setReset(false); setForgot(true); }}>
            <AppText variant="caption" style={styles.link}>Forgot?</AppText>
          </Pressable>
        )} />
      {signup && <AppField {...fields.repeatField} editable={!loading} onSubmitEditing={submit} />}
      <AuthNotice error={error} />
      <AppButton label={signup ? "Create account" : "Sign in"} arrow loading={loading} onPress={submit} />
      <View>
        {!vendor && <AppButton variant="link" prompt="Just looking?" label="Explore as a guest"
          disabled={loading} onPress={() => router.dismissTo("/(tabs)")} />}
        {!redirectTo && <AppButton variant="link" disabled={loading}
          prompt={vendor ? "Here to shop?" : "Have a shop?"} label={vendor ? "Buyer sign in" : "Sell on Kapray"}
          onPress={() => router.replace(vendor ? "/(auth)/buyer/signin" : "/(auth)/vendor/signin")} />}
      </View>
      {forgot && <ForgotPasswordModal initialEmail={fields.email} onClose={() => setForgot(false)}
        onReset={(email) => { fields.clear(email); setForgot(false); setReset(true); }} />}
    </ScrollView>
  );
}
