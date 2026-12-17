import { buyerDestination, accountRole } from "@/utils/auth/navigation";
import { authMessage, emailCodeField } from "@/utils/auth/credentials";

describe("account entry", () => {
  it.each(["buyer", "vendor", "unknown"])("uses the signed-in account role for %s", (role) => {
    expect(accountRole(role)).toBe(role === "unknown" ? null : role);
  });

  it("resumes a mounted checkout without replaying the order", () => {
    expect(buyerDestination("checkout", "purchase/payment")).toBe("back");
    expect(buyerDestination("checkout", "(tabs)")).toBe("back");
    expect(buyerDestination("checkout", "index")).toBe("/(tabs)");
  });

  it("keeps existing tracking and review screens or opens the requested destination", () => {
    const review = "/(buyer)/review-vendor-modal?orderId=11&vendorId=32";
    expect(buyerDestination(review, "(buyer)/review-vendor-modal")).toBe("back");
    expect(buyerDestination(review)).toBe(review);
    expect(buyerDestination("/orders/track", "orders/track")).toBe("back");
    expect(buyerDestination("/orders/track")).toBe("/orders/track");
  });

  it.each([undefined, ["/orders/track"], "/vendor", "https://example.com",
    "/(buyer)/review-vendor-modal?orderId=1&vendorId=x"])("ignores unsupported return paths %p", (path) => {
    expect(buyerDestination(path)).toBe("/(tabs)");
  });

  it("keeps leading zeroes and gives a useful expired-code message", () => {
    expect(emailCodeField.sanitizeText("00 123-456")).toBe("00123456");
    expect(authMessage({ code: "otp_expired" })).toContain("request another");
  });
});
