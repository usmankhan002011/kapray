// utils/supabase/client.ts

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/supabase/supabase";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";

const backend = Constants.expoConfig?.extra?.backend;
if (!backend?.url || !backend?.publishableKey) {
  throw new Error("Kapray's Supabase configuration is missing. Rebuild with the correct environment.");
}

export const supabase = createClient<Database>(backend.url, backend.publishableKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Recovery must never replace the signed-in shopper or enter persisted app state.
export function createRecoveryClient() {
  return createClient<Database>(backend.url, backend.publishableKey, {
    auth: {
      storageKey: "kapray-password-recovery",
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
