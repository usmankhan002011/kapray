// app/vendor/profile/(tabs)/_layout.tsx
import { screenColors as stylesVars } from "@/constants/theme";
import { fontFamilies } from "@/constants/typography";
import { Tabs } from "expo-router/js-tabs";
import { View, Text, StyleSheet } from "react-native";

function CircleTab({ label, focused }: { label: string; focused: boolean }) {
  return (
    <View style={[styles.circle, focused && styles.circleActive]}>
      <Text style={[styles.circleText, focused && styles.circleTextActive]}>
        {label}
      </Text>
    </View>
  );
}

export default function VendorProfileTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
      }}
    >
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ focused }) => (
            <CircleTab label="SETTINGS" focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="products"
        options={{
          tabBarIcon: ({ focused }) => (
            <CircleTab label="PRODUCTS" focused={focused} />
          ),
        }}
      />

      <Tabs.Screen
        name="orders"
        options={{
          tabBarIcon: ({ focused }) => (
            <CircleTab label="ORDERS" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 66,
    paddingBottom: 0,
    paddingTop: 0,
    backgroundColor: stylesVars.cardBg,
    borderTopWidth: 1,
    borderTopColor: stylesVars.border,
  },

  circle: {
    width: 112,
    height: 40,
    borderRadius: 999,
    backgroundColor: stylesVars.blueSoft,
    borderWidth: 1,
    borderColor: stylesVars.blueBorder,
    alignItems: "center",
    justifyContent: "center",
  },

  circleActive: {
    backgroundColor: stylesVars.blue,
  },

  circleText: {
    fontSize: 12,
    fontFamily: fontFamilies.bold,
    color: stylesVars.blue,
  },

  circleTextActive: {
    color: stylesVars.white,
  },
});
