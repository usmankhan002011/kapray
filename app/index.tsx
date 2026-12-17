import { useRouter } from "expo-router";
import { Image, ScrollView, useWindowDimensions, View } from "react-native";
import { authStyles as styles } from "@/components/auth/authStyles";
import { AppButton } from "@/components/ui/AppButton";
import { AppText } from "@/components/ui/AppText";
import { KaprayBrand } from "@/components/ui/KaprayBrand";
import { palette, ui } from "@/constants/theme";
import { useAppSelector } from "@/store/hooks";
import { SignOutButton } from "@/components/auth/SignOutButton";

export default function MainPage() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const compact = height < 730;
  const buyer = useAppSelector((s) => s.buyer.isAuthenticated);
  const vendor = useAppSelector((s) => !!s.vendor.auth_user_id);
  const guest = !buyer && !vendor;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.page, { justifyContent: "center" }, compact && { gap: 8, paddingVertical: 10 }]}>
      <View style={{ gap: 6 }}>
        <KaprayBrand />
        <AppText variant="caption" style={styles.tagline}>FIND YOUR KIND OF BEAUTIFUL</AppText>
      </View>
      <Image source={require("@/assets/branding/embroidery.jpg")} style={[styles.arch, compact ? { height: Math.max(84, height - 470) } : styles.embroidery]} />
      <AppText variant="heading" accessibilityRole="header" style={styles.headline}>
        {guest ? <>A wardrobe that{"\n"}feels like <AppText variant="accent" style={[styles.headline, { color: palette.accent }]}>you.</AppText></> : "Welcome back."}
      </AppText>
      <AppText variant={compact ? "caption" : "label"} style={[ui.muted, ui.center, !compact && { paddingHorizontal: 8 }]}>
        {guest ? "Discover beautiful pieces, find your favourite makers, and make every day your own."
          : vendor ? "Your shop and orders are ready to manage." : "Pick up where you left off or find something new."}
      </AppText>
      <View style={{ gap: compact ? 6 : 10 }}>
        <AppButton arrow label={guest ? "Explore as a guest" : "Continue shopping"}
          onPress={() => router.navigate("/(tabs)")} />
        {guest && (
          <>
            <AppButton variant="secondary" label="Sign in" onPress={() => router.push("/(auth)/buyer/signin")} />
            <View>
              <AppButton variant="link" prompt="New to Kapray?" label="Create an account"
                onPress={() => router.push("/(auth)/buyer/signup")} />
              <AppButton variant="link" prompt="Have a shop?" label="Sell on Kapray"
                onPress={() => router.push("/(auth)/vendor/signin")} />
            </View>
          </>
        )}
        {vendor && <AppButton variant="secondary" label="Open vendor dashboard" onPress={() => router.dismissTo("/vendor")} />}
        {!guest && <SignOutButton />}
      </View>
    </ScrollView>
  );
}
