import { ApiRequestError, apiBasePath, apiRequest, jsonPost, readJson } from "./apiClient";

export type AuthUser = {
  id: string;
  email: string;
};

type SignInDetails = { email: string; password: string };

type SignUpDetails = SignInDetails & { firstName: string; lastName: string };

// Sends a request to the authentication API.
function authRequest(path: string, options: RequestInit = {}) {
  return apiRequest("/auth" + path, options);
}

// Registers a new account and returns the verification requirement.
export async function signUp(details: SignUpDetails) {
  const response = await authRequest("/register/talent", jsonPost(details));
  return readJson<{ user: AuthUser; emailVerificationRequired: true }>(response);
}

// Signs in with email and password and returns the account.
export async function signIn(details: SignInDetails) {
  const response = await authRequest("/login", jsonPost(details));
  const { user } = await readJson<{ user: AuthUser }>(response);
  return user;
}

// Redirects the browser to the Google sign-in endpoint.
export function startGoogleSignIn() {
  window.location.assign(`${apiBasePath}/auth/google`);
}

// Sends an email verification token to the API.
export async function verifyEmail(token: string) {
  const response = await authRequest("/verify-email", jsonPost({ token }));
  return readJson<{ message: string }>(response);
}

// Requests an email change using the current password.
export async function requestEmailChange(newEmail: string, currentPassword: string) {
  await authRequest("/email/change", jsonPost({ newEmail, currentPassword }));
}

// Confirms an email change using its verification token.
export async function confirmEmailChange(token: string) {
  await authRequest("/email/change/verify", jsonPost({ token }));
}

// Requests a password reset link for an email address.
export async function requestPasswordReset(email: string) {
  await authRequest("/forgot-password", jsonPost({ email }));
}

// Submits a new password and handles invalid reset tokens.
export async function resetPassword(token: string, newPassword: string): Promise<"updated" | "invalid"> {
  try {
    await authRequest("/reset-password", jsonPost({ token, newPassword }));
    return "updated";
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 400) return "invalid";
    throw error;
  }
}

// Loads the signed-in account or returns null for a guest.
export async function getSession(signal: AbortSignal): Promise<AuthUser | null> {
  try {
    const response = await authRequest("/session", { cache: "no-store", signal });
    const { user } = await readJson<{ user: AuthUser | null }>(response);
    return user;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) return null;
    throw error;
  }
}

// Revokes the current login session through the API.
export async function signOut() {
  await authRequest("/logout", { method: "POST" });
}

// Requests temporary account deactivation.
export async function deactivateAccount() {
  await authRequest("/account/deactivate", { method: "PATCH" });
}

// Requests permanent account deletion.
export async function deleteAccount() {
  await authRequest("/account", { method: "DELETE" });
}
