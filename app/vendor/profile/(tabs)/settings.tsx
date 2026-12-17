import React from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Redirect, useRouter } from "expo-router";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { useAppSelector } from "@/store/hooks";
import {
  apColors as stylesVars,
  apFontFamily,
  apRadii,
} from "@/components/product/addProductStyles";

type SettingsIconName = React.ComponentProps<typeof MaterialIcons>["name"];

function SettingsActionRow({
  icon,
  label,
  onPress,
}: {
  icon: SettingsIconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionRow,
        pressed ? styles.pressed : null,
      ]}
    >
      <View style={styles.actionIconBox}>
        <MaterialIcons name={icon} size={19} color={stylesVars.blue} />
      </View>
      <Text style={styles.actionText}>{label}</Text>
      <MaterialIcons name="chevron-right" size={22} color={stylesVars.mutedText} />
    </Pressable>
  );
}

export default function VendorSettingsScreen() {
  const router = useRouter();
  const vendor = useAppSelector((s) => s.vendor);

  const vendorId = vendor?.id;
  const hasShop = vendor?.has_shop;

  if (!vendorId) {
    return <Redirect href="/(auth)/vendor/signin" />;
  }

  if (!hasShop) {
    return <Redirect href="/vendor/create-shop" />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>

        <SignOutButton />
      </View>

      <View style={styles.card}>
        <SettingsActionRow
          icon="storefront"
          label="View Profile"
          onPress={() => router.push("/vendor/profile/view-profile")}
        />

        <SettingsActionRow
          icon="rate-review"
          label="Reviews"
          onPress={() => router.push("/vendor/profile/reviews")}
        />

        <SettingsActionRow
          icon="edit"
          label="Edit Shop"
          onPress={() => router.push("/vendor/profile/edit-vendor")}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: stylesVars.bg,
  },

  content: {
    padding: 16,
    paddingBottom: 96,
    backgroundColor: stylesVars.bg,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  title: {
    flex: 1,
    fontFamily: apFontFamily,
    fontSize: 20,
    fontWeight: "800",
    color: stylesVars.text,
    letterSpacing: 0,
  },

  card: {
    marginTop: 14,
    borderRadius: apRadii.card,
    borderWidth: 1,
    borderColor: stylesVars.border,
    backgroundColor: stylesVars.cardBg,
    padding: 10,
    gap: 10,
  },

  actionRow: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: apRadii.control,
    borderWidth: 1,
    borderColor: stylesVars.blueBorder,
    backgroundColor: stylesVars.blueSoft,
  },

  actionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: stylesVars.white,
    alignItems: "center",
    justifyContent: "center",
  },

  actionText: {
    flex: 1,
    fontFamily: apFontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: stylesVars.blue,
    letterSpacing: 0,
  },

  pressed: {
    opacity: 0.82,
  },
});
