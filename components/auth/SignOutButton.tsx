import { useState } from "react";
import { AppButton } from "@/components/ui/AppButton";
import { AppModal } from "@/components/ui/AppModal";
import { signOutOrThrow } from "@/services/auth/auth";
import { AuthNotice } from "./AuthNotice";

export function SignOutButton() {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setLoading(true);
    try {
      await signOutOrThrow();
      setVisible(false);
    } catch {
      setError("Couldn’t sign out. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AppButton variant="link" label="Sign out" onPress={() => { setError(""); setVisible(true); }} />
      {visible && <AppModal title="Sign out of Kapray?" busy={loading} onClose={() => setVisible(false)}>
        <AuthNotice error={error} />
        <AppButton label="Sign out" loading={loading} onPress={signOut} />
      </AppModal>}
    </>
  );
}
