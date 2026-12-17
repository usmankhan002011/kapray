import { useState } from "react";
import { AppButton } from "@/components/ui/AppButton";
import { AppField } from "@/components/ui/AppField";
import { AppText } from "@/components/ui/AppText";
import { AppModal } from "@/components/ui/AppModal";
import { ui } from "@/constants/theme";
import { finishPasswordReset, resetPassword } from "@/services/auth/auth";
import { authMessage, emailCodeField } from "@/utils/auth/credentials";
import { AuthNotice } from "./AuthNotice";
import { useCredentials } from "./useCredentials";

type Props = { initialEmail: string; onClose: () => void; onReset: (email: string) => void };

export function ForgotPasswordModal({ initialEmail, onClose, onReset }: Props) {
  const fields = useCredentials("reset", initialEmail);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);
  const [pending, setPending] = useState<"send" | "change" | null>(null);
  const busy = pending !== null;

  async function submit(send: boolean) {
    if (busy || !fields.validate(send)) return;
    setPending(send ? "send" : "change");
    setError("");
    try {
      if (send) {
        const result = await resetPassword(fields.email);
        if (result.error) throw result.error;
        fields.clear();
        setCode("");
        setResent(sent);
        setSent(true);
      } else {
        await finishPasswordReset(fields.email, code, fields.password);
        onReset(fields.email);
      }
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setPending(null);
    }
  }

  return (
    <AppModal title={sent ? "Choose a new password" : "Reset password"} onClose={onClose} busy={busy}>
      <AppText variant="label" style={ui.muted}>
        {sent ? `If you have an account, check ${fields.email} for your 8-digit code.` : "Enter your email to receive a reset code."}
      </AppText>
      {sent ? (
        <>
          <AppField {...emailCodeField} label="Reset code" value={code} editable={!busy}
            onChangeText={(value) => { setCode(value); setResent(false); setError(""); }} />
          <AppField {...fields.passwordField} editable={!busy} />
          <AppField {...fields.repeatField} editable={!busy} />
        </>
      ) : <AppField {...fields.emailField} editable={!busy} />}
      <AuthNotice error={error} message={resent ? "Code requested. Check your latest email." : ""} />
      <AppButton label={sent ? "Change password" : "Send reset code"} arrow
        loading={sent ? pending === "change" : busy} disabled={sent && (code.length !== 8 || pending === "send")}
        onPress={() => submit(!sent)} />
      {sent && <AppButton variant="link" label="Request a new code" disabled={pending === "change"}
        loading={pending === "send"} onPress={() => submit(true)} />}
    </AppModal>
  );
}
