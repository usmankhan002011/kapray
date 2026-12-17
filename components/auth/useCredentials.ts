import { useState } from "react";
import { minPasswordLength } from "@/utils/auth/credentials";

export function useCredentials(mode: "signin" | "signup" | "reset", initialEmail = "") {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [attempted, setAttempted] = useState(false);
  const creating = mode !== "signin";
  const emailError = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? "" : "Enter a valid email address.";
  const passwordError = creating && password.length < minPasswordLength
    ? `Use at least ${minPasswordLength} characters.` : password ? "" : "Enter your password.";
  const repeatError = creating && password !== repeat ? "Passwords do not match." : "";

  return {
    email: email.trim(), password, attempted,
    validate(emailOnly = false) {
      setAttempted(true);
      return !emailError && (emailOnly || (!passwordError && !repeatError));
    },
    clear(nextEmail = email) {
      setEmail(nextEmail);
      setPassword("");
      setRepeat("");
      setAttempted(false);
    },
    emailField: {
      label: "Email address", placeholder: "you@example.com", autoCapitalize: "none",
      autoComplete: "email", autoCorrect: false, keyboardType: "email-address",
      value: email, onChangeText: setEmail, error: attempted ? emailError : "",
    } as const,
    passwordField: {
      label: mode === "reset" ? "New password" : "Password", secureTextEntry: true,
      placeholder: creating ? `At least ${minPasswordLength} characters` : "Enter your password",
      autoComplete: creating ? "new-password" : "current-password",
      value: password, onChangeText: setPassword, error: attempted ? passwordError : "",
    } as const,
    repeatField: {
      label: "Confirm password", placeholder: "Repeat your password", secureTextEntry: true,
      autoComplete: "new-password", value: repeat, onChangeText: setRepeat, error: attempted ? repeatError : "",
    } as const,
  };
}
