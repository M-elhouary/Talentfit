import { ApiRequestError, apiBasePath, apiRequest, jsonPost, readJson } from "./apiClient";

export type AuthUser = {
  id: string;
  email: string;
};

type SignInDetails = { email: string; password: string };

type SignUpDetails = SignInDetails & { firstName: string; lastName: string };

function authRequest(path: string, options: RequestInit = {}) {
  return apiRequest("/auth" + path, options);
}

export async function signUp(details: SignUpDetails) {
  const response = await authRequest("/register/talent", jsonPost(details));
  return readJson<{ user: AuthUser; emailVerificationRequired: true }>(response);
}

export async function signIn(details: SignInDetails) {
  const response = await authRequest("/login", jsonPost(details));
  const { user } = await readJson<{ user: AuthUser }>(response);
  return user;
}

export function startGoogleSignIn() {
  window.location.assign(`${apiBasePath}/auth/google`);
}

export async function verifyEmail(token: string) {
  const response = await authRequest("/verify-email", jsonPost({ token }));
  return readJson<{ message: string }>(response);
}

export async function requestEmailChange(newEmail: string, currentPassword: string) {
  await authRequest("/email/change", jsonPost({ newEmail, currentPassword }));
}

export async function confirmEmailChange(token: string) {
  await authRequest("/email/change/verify", jsonPost({ token }));
}

export async function requestPasswordReset(email: string) {
  await authRequest("/forgot-password", jsonPost({ email }));
}

export async function resetPassword(token: string, newPassword: string): Promise<"updated" | "invalid"> {
  try {
    await authRequest("/reset-password", jsonPost({ token, newPassword }));
    return "updated";
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 400) return "invalid";
    throw error;
  }
}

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

export async function signOut() {
  await authRequest("/logout", { method: "POST" });
}

export async function deactivateAccount() {
  await authRequest("/account/deactivate", { method: "PATCH" });
}

export async function deleteAccount() {
  await authRequest("/account", { method: "DELETE" });
}
