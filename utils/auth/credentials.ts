export const minPasswordLength = 6;

export const emailCodeField = {
  keyboardType: "number-pad",
  autoComplete: "one-time-code",
  maxLength: 8,
  placeholder: "8-digit code",
  sanitizeText: (value: string) => value.replace(/\D/g, ""),
} as const;

export function authMessage(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? error.code : "";
  switch (code) {
    case "invalid_credentials": return "Check your email and password, or reset your password.";
    case "otp_expired": return "That code is invalid or expired. Try the latest code or request another.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit": return "Please wait a moment before trying again.";
    case "same_password": return "Choose a different password and request a new code.";
    case "weak_password": return "Choose a stronger password and try again.";
    case "user_already_exists": return "Try signing in or resetting your password.";
    default: return error instanceof Error ? error.message : "Something went wrong. Please try again.";
  }
}
