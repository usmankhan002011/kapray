import {
  confirmRegistration,
  finishPasswordReset,
  registerAccount,
  resendRegistrationCode,
  signInWithEmail,
  createGoogleVendor,
  getAppSession,
  getCurrentUser,
  getVendorForAuthUser,
  resetPassword,
  signInWithGoogleIdToken,
  signOut,
  signOutOrThrow,
  subscribeToAuthStateChanges,
  updateAuthUserMetadata,
} from "../auth";
import {
  recoveryAuth,
  resendMock,
  signUpMock,
  signInWithPasswordMock,
  verifyOtpMock,
  createQueryMock,
  getSessionMock,
  getUserMock,
  onAuthStateChangeMock,
  registerTableQuery,
  resetPasswordForEmailMock,
  resetSupabaseMock,
  signInWithIdTokenMock,
  signOutMock,
  updateUserMock,
} from "../../__tests__/supabaseClientMock";

beforeEach(resetSupabaseMock);

describe("auth service", () => {
  it("returns the current app session", async () => {
    const session = { access_token: "token" };
    getSessionMock.mockResolvedValueOnce({ data: { session }, error: null });

    await expect(getAppSession()).resolves.toEqual({
      data: { session },
      error: null,
    });
  });

  it("returns the current authenticated user", async () => {
    const result = { data: { user: { id: "user-7" } }, error: null };
    getUserMock.mockResolvedValueOnce(result);

    await expect(getCurrentUser()).resolves.toEqual(result);
  });

  it("subscribes to auth state changes", () => {
    const callback = jest.fn();

    subscribeToAuthStateChanges(callback);

    expect(onAuthStateChangeMock).toHaveBeenCalledWith(callback);
  });

  it("loads the vendor row for an authenticated user", async () => {
    const vendor = { id: 7, auth_user_id: "user-7" };
    const query = createQueryMock({
      maybeSingle: { data: vendor, error: null },
    });
    registerTableQuery("my_vendor", query);

    await expect(getVendorForAuthUser("user-7")).resolves.toEqual({
      data: vendor,
      error: null,
    });
    expect(query.select).toHaveBeenCalledWith("*");
    expect(query.eq).toHaveBeenCalledWith("auth_user_id", "user-7");
  });

  it("sends password resets and signs users out", async () => {
    await resetPassword("buyer@example.com");
    await signOut();

    expect(resetPasswordForEmailMock).toHaveBeenCalledWith(
      "buyer@example.com",
    );
    expect(signOutMock).toHaveBeenCalledTimes(1);
  });

  it("throws when sign-out fails", async () => {
    const error = new Error("sign out failed");
    signOutMock.mockResolvedValueOnce({ error });

    await expect(signOutOrThrow()).rejects.toBe(error);
  });

  it("signs in with a Google ID token and updates auth metadata", async () => {
    await signInWithGoogleIdToken("google-token");
    await updateAuthUserMetadata({ role: "vendor", name: "Vendor" });

    expect(signInWithIdTokenMock).toHaveBeenCalledWith({
      provider: "google",
      token: "google-token",
    });
    expect(updateUserMock).toHaveBeenCalledWith({
      data: { role: "vendor", name: "Vendor" },
    });
  });

  it("creates the initial vendor row for a Google login", async () => {
    const payload = {
      name: "Vendor",
      auth_user_id: "user-7",
      owner_user_id: "user-7",
    };
    const query = createQueryMock({ insert: { data: null, error: null } });
    registerTableQuery("vendor", query);

    await createGoogleVendor(payload);

    expect(query.insert).toHaveBeenCalledWith(payload);
  });
});

describe("email accounts", () => {
  it.each(["buyer", "vendor"] as const)("registers a %s with an email challenge", async (role) => {
    signUpMock.mockResolvedValueOnce({ data: { session: null }, error: null });
    await expect(registerAccount(role, " Sam ", " user@example.com ", "pass word"))
      .resolves.toEqual({ needsConfirmation: true });
    expect(signUpMock).toHaveBeenCalledWith({
      email: "user@example.com", password: "pass word",
      options: { data: { name: "Sam", role } },
    });
  });

  it("allows immediate signup when the server returns a session", async () => {
    signUpMock.mockResolvedValueOnce({ data: { session: {} }, error: null });
    await expect(registerAccount("buyer", "Sam", "user@example.com", "password"))
      .resolves.toEqual({ needsConfirmation: false });
  });

  it("trims only the sign-in email", async () => {
    signInWithPasswordMock.mockResolvedValueOnce({ data: { session: {} }, error: null });
    await signInWithEmail(" user@example.com ", "  password ");
    expect(signInWithPasswordMock).toHaveBeenCalledWith({
      email: "user@example.com", password: "  password ",
    });
  });

  it("allows an unconfirmed user to resume signup", async () => {
    signInWithPasswordMock.mockResolvedValueOnce({ error: { code: "email_not_confirmed" } });
    await expect(signInWithEmail("user@example.com", "pass word"))
      .resolves.toEqual({ needsConfirmation: true });
  });

  it("propagates a failed sign-in", async () => {
    const error = new Error("Sign-in failed");
    signInWithPasswordMock.mockResolvedValueOnce({ error });
    await expect(signInWithEmail("user@example.com", "pass word")).rejects.toBe(error);
  });

  it("resends and validates the signup code on the app client", async () => {
    const email = "user@example.com";
    resendMock.mockResolvedValueOnce({ error: null });
    verifyOtpMock.mockResolvedValueOnce({ data: { session: {} }, error: null });
    await resendRegistrationCode(email);
    await confirmRegistration(email, " 00012345 ");
    expect(resendMock).toHaveBeenCalledWith({ type: "signup", email });
    expect(verifyOtpMock).toHaveBeenCalledWith({ type: "signup", email, token: "00012345" });
  });

  it("isolates a successful reset from the shopping session", async () => {
    recoveryAuth.verifyOtp.mockResolvedValueOnce({ data: { session: {} }, error: null });
    recoveryAuth.updateUser.mockResolvedValueOnce({ error: null });
    await finishPasswordReset(" user@example.com ", "00012345", "new password");
    expect(recoveryAuth.verifyOtp).toHaveBeenCalledWith({
      type: "recovery", token: "00012345", email: "user@example.com",
    });
    expect(recoveryAuth.updateUser).toHaveBeenCalledWith({ password: "new password" });
    expect(recoveryAuth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(updateUserMock).not.toHaveBeenCalled();
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it("refuses a malformed code before contacting Supabase", async () => {
    await expect(finishPasswordReset("user@example.com", "bad", "new password")).rejects.toThrow();
    expect(recoveryAuth.verifyOtp).not.toHaveBeenCalled();
  });

  it("does not change a password for an expired code", async () => {
    recoveryAuth.verifyOtp.mockResolvedValueOnce({ error: new Error("Expired") });
    await expect(finishPasswordReset("user@example.com", "00123456", "new password")).rejects.toThrow("Expired");
    expect(recoveryAuth.updateUser).not.toHaveBeenCalled();
  });

  it("ends the recovery session even if the password is rejected", async () => {
    recoveryAuth.verifyOtp.mockResolvedValueOnce({ data: { session: {} }, error: null });
    recoveryAuth.updateUser.mockResolvedValueOnce({ error: new Error("Weak") });
    await expect(finishPasswordReset("user@example.com", "00123456", "password")).rejects.toThrow("Weak");
    expect(recoveryAuth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
});
