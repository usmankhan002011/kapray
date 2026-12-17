import { type Href, router, useRootNavigationState, useSegments, useGlobalSearchParams } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { Modal, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { AppText } from "@/components/ui/AppText";
import { ui } from "@/constants/theme";
import {
  getVendorForAuthUser, signOutOrThrow, subscribeToAuthStateChanges, type AccountType,
} from "@/services/auth/auth";
import { useAppDispatch } from "@/store/hooks";
import { clearBuyer, setBuyer } from "@/store/buyerSlice";
import { clearSelectedVendor, setSelectedVendor, type VendorState } from "@/store/vendorSlice";
import { buyerDestination, accountRole } from "@/utils/auth/navigation";

SplashScreen.preventAutoHideAsync();

export default function AppStarter() {
  const dispatch = useAppDispatch();
  const navigation = useRootNavigationState();
  const segments = useSegments();
  const { redirectTo } = useGlobalSearchParams<{ redirectTo?: string }>();
  const [pending, setPending] = useState<{ role: AccountType | null; signedOut: boolean }>();
  const handled = useRef<typeof pending>(undefined);
  const [failure, setFailure] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let revision = 0;
    let lastAccount: string | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data: listener } = subscribeToAuthStateChanges((event, session) => {
      const user = session?.user;
      const role = accountRole(user?.user_metadata?.role);
      const key = JSON.stringify([user?.id, role]);
      if (lastAccount === key && event !== "USER_UPDATED") return;
      lastAccount = key;
      const current = ++revision;

      // Return from the Supabase callback before requesting data with the same auth lock.
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          if (role === "vendor" && user) {
            const { data, error } = await getVendorForAuthUser(user.id);
            if (current !== revision) return;
            if (error) throw error;
            const vendor = data as Partial<VendorState> | null;
            dispatch(clearBuyer());
            dispatch(clearSelectedVendor());
            dispatch(setSelectedVendor({
              ...vendor,
              id: vendor?.id ?? null,
              auth_user_id: user.id,
              name: vendor?.name ?? user.user_metadata?.name ?? null,
              email: vendor?.email ?? user.email ?? null,
              has_shop: vendor?.has_shop ?? Boolean(vendor?.shop_name),
            }));
          } else {
            dispatch(clearSelectedVendor());
            dispatch(clearBuyer());
            if (role === "buyer" && user) {
              dispatch(setBuyer({
                userId: user.id, email: user.email ?? null, name: user.user_metadata?.name ?? null,
                role, isAuthenticated: true,
              }));
            }
          }
          setFailure("");
          setPending({ role, signedOut: event === "SIGNED_OUT" });
        } catch {
          if (current !== revision) return;
          dispatch(clearBuyer());
          dispatch(clearSelectedVendor());
          setFailure("We couldn’t load your shop. Check your connection and try again.");
        } finally {
          if (current === revision) void SplashScreen.hideAsync();
        }
      }, 0);
    });
    return () => {
      revision++;
      clearTimeout(timer);
      listener.subscription.unsubscribe();
    };
  }, [dispatch, attempt]);

  useEffect(() => {
    if (!navigation?.key || !pending || handled.current === pending) return;
    handled.current = pending;
    const inVendor = segments[0] === "vendor";
    if (pending.signedOut) {
      router.dismissTo("/");
    } else if (pending.role === "vendor") {
      if (!inVendor) router.dismissTo("/vendor");
    } else if (pending.role === "buyer") {
      if (segments[0] !== "(auth)" && !inVendor && segments.length) return;
      const previous = router.canGoBack() ? navigation.routes[navigation.index - 1]?.name : undefined;
      const destination = buyerDestination(redirectTo, previous);
      if (destination === "back") router.back();
      else router.dismissTo(destination as Href);
    } else if (inVendor) {
      router.replace("/(auth)/vendor/signin");
    }
  }, [pending, navigation, redirectTo, segments]);

  return (
    <>
      <StatusBar hidden />
      {!!failure && (
        <Modal animationType="fade">
          <View style={[ui.screen, ui.page, { justifyContent: "center" }]}>
            <AppText variant="heading">Your shop</AppText>
            <AppText accessibilityRole="alert">{failure}</AppText>
            <AppButton label="Try again" onPress={() => setAttempt((n) => n + 1)} />
            <AppButton variant="link" label="Sign out"
              onPress={() => signOutOrThrow().catch(() => setFailure("Couldn’t sign out. Please try again."))} />
          </View>
        </Modal>
      )}
    </>
  );
}
