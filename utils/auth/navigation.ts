import type { AccountType } from "@/services/auth/auth";

export function accountRole(role: unknown): AccountType | null {
  return role === "buyer" || role === "vendor" ? role : null;
}

// Only a mounted checkout can resume. Its order details never go through auth URLs.
export function buyerDestination(target: unknown, previous?: string) {
  if (target === "checkout" && (previous === "purchase/payment" || previous === "(tabs)")) {
    return "back";
  }
  if (target === "/orders/track") return previous === "orders/track" || previous === "(tabs)" ? "back" : target;
  if (typeof target === "string" && /^\/\(buyer\)\/review-vendor-modal\?orderId=\d+&vendorId=\d+$/.test(target)) {
    return previous === "(buyer)/review-vendor-modal" ? "back" : target;
  }
  return "/(tabs)";
}
