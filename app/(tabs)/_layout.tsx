import Feather from "@expo/vector-icons/Feather";
import { Tabs } from "expo-router/js-tabs";
import { HapticTab } from "@/components/haptic-tab";
import { palette } from "@/constants/theme";
import { fontFamilies } from "@/constants/typography";

const tabs = [
  ["index", "Home", "home"],
  ["shops", "Discover", "compass"],
  ["saved", "Saved", "heart"],
  ["you", "You", "user"],
] as const;

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarButton: HapticTab,
      tabBarActiveTintColor: palette.accent, tabBarInactiveTintColor: palette.muted,
      tabBarStyle: { backgroundColor: palette.card, borderTopColor: palette.borderSoft, paddingTop: 4 },
      tabBarLabelStyle: { fontFamily: fontFamilies.semiBold, fontSize: 11 },
    }}>
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{
          title, tabBarIcon: ({ focused }) => <Feather name={icon} size={21} color={focused ? palette.accent : palette.muted} />,
        }} />
      ))}
      <Tabs.Screen name="flow" options={{ href: null }} />
    </Tabs>
  );
}
