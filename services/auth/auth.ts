import { minPasswordLength } from "@/utils/auth/credentials";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import type { TablesInsert } from "@/supabase/supabase";
import { appSupabase, createRecoveryClient } from "@/services/supabase";

export type AccountType = "buyer" | "vendor";

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await appSupabase.auth.signInWithPassword({
    email: email.trim(), password,
  });
  if (error?.code === "email_not_confirmed") return { needsConfirmation: true };
  if (error) throw error;
  if (!data.session) throw new Error("Sign in again to continue.");
  return { needsConfirmation: false };
}

export async function registerAccount(
  role: AccountType, name: string, email: string, password: string,
) {
  const { data, error } = await appSupabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { role, name: name.trim() } },
  });
  if (error) throw error;
  return { needsConfirmation: !data.session };
}

function emailCode(value: string) {
  const code = value.trim();
  if (!/^[0-9]{8}$/.test(code)) throw new Error("Enter the 8-digit code from your email.");
  return code;
}

export async function confirmRegistration(email: string, code: string) {
  const { data, error } = await appSupabase.auth.verifyOtp({
    type: "signup", email: email.trim(), token: emailCode(code),
  });
  if (error) throw error;
  if (!data.session) throw new Error("Please sign in to continue.");
}

export async function resendRegistrationCode(email: string) {
  const { error } = await appSupabase.auth.resend({ type: "signup", email: email.trim() });
  if (error) throw error;
}

export async function finishPasswordReset(email: string, code: string, password: string) {
  const token = emailCode(code);
  if (password.length < minPasswordLength) throw new Error(`Use at least ${minPasswordLength} characters.`);
  const { auth } = createRecoveryClient();
  const { data, error } = await auth.verifyOtp({
    type: "recovery", email: email.trim(), token,
  });
  if (error) throw error;
  if (!data.session) throw new Error("Request a new password reset code.");
  try {
    const result = await auth.updateUser({ password });
    if (result.error) throw result.error;
  } finally {
    // Only this short-lived recovery session belongs to this client.
    await auth.signOut({ scope: "local" }).catch(() => undefined);
  }
}

export function getAppSession() {
  return appSupabase.auth.getSession();
}

export function getCurrentUser() {
  return appSupabase.auth.getUser();
}

export function subscribeToAuthStateChanges(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
) {
  return appSupabase.auth.onAuthStateChange(callback);
}

export function getVendorForAuthUser(authUserId: string) {
  return appSupabase
    .from("my_vendor")
    .select("*")
    .eq("auth_user_id", authUserId)
    .maybeSingle();
}

export function resetPassword(email: string) {
  return appSupabase.auth.resetPasswordForEmail(email.trim());
}

export function signOut() {
  return appSupabase.auth.signOut();
}

export async function signOutOrThrow(): Promise<void> {
  const { error } = await signOut();
  if (error) throw error;
}

export function signInWithGoogleIdToken(token: string) {
  return appSupabase.auth.signInWithIdToken({
    provider: "google",
    token,
  });
}

export function updateAuthUserMetadata(data: Record<string, unknown>) {
  return appSupabase.auth.updateUser({ data });
}

export function createGoogleVendor(payload: TablesInsert<"vendor">) {
  return appSupabase.from("vendor").insert(payload);
}
