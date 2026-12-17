import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { useEffect } from "react";
import "react-native-reanimated";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { ui } from "@/constants/theme";
import { appFonts } from "@/constants/typography";
import { store } from "@/store";
import { Provider } from "react-redux";

import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AppStarter from "@/components/AppStarter";

export const unstable_settings = {
  anchor: "index",
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);

  useEffect(() => {
    if (fontError) {
      console.warn("Could not load Kapray fonts:", fontError);
    }
  }, [fontError]);

  // AppStarter owns the splash screen; mount it after fonts settle so it
  // cannot dismiss the splash early or leave startup stuck on a font error.
  if (!fontsLoaded && !fontError) return null;

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <AppStarter />
          <SafeAreaView style={ui.screen}>
            <Stack
              screenOptions={{
                headerShown: false,
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

              <Stack.Screen
                name="modal"
                options={{ presentation: "modal", title: "Modal" }}
              />

              <Stack.Screen
                name="results-filters"
                options={{ presentation: "modal", title: "Filters" }}
              />
            </Stack>
          </SafeAreaView>
        </KeyboardProvider>
      </SafeAreaProvider>
    </Provider>
  );
}
