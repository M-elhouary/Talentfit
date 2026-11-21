export type User = {
  id: string;
  email: string;
  role: "TALENT" | "COMPANY" | "ADMIN";
};

// Cookies keep the session. Never store the password or session token in the browser.
export async function authRequest(path: string, data?: Record<string, FormDataEntryValue>) {
  const response = await fetch(`/api/v1/auth/${path}`, {
    method: data ? "POST" : "GET",
    credentials: "include",
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  if (path === "session" && response.status === 401) return null;
  if (response.status === 204) return null;
  if (response.status >= 500) throw new Error("Unable to connect. Please try again shortly.");

  const result = await response.json();
  if (!response.ok) {
    const issue = result.error?.details?.[0];
    const message = issue ? `${issue.field}: ${issue.message}` : result.error?.message;
    throw new Error(message || "Please check your details.");
  }
  return result.user as User;
}
