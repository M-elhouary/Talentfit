export type AuthUser = {
  id: string;
  email: string;
  role: "TALENT" | "COMPANY" | "ADMIN";
};

type SignInDetails = { email: string; password: string };
type SignUpDetails = SignInDetails & { firstName: string; lastName: string };

type ErrorBody = {
  error?: {
    message?: string;
    details?: { field: string; message: string }[];
  };
};

class AuthRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function authRequest(path: string, options: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch("/api/v1/auth" + path, {
      ...options,
      credentials: "include",
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error("Could not reach TalentFit. Try again in a moment.");
  }

  if (!response.ok) {
    const body: ErrorBody | null = await response.json().catch(() => null);
    const issues = body?.error?.details?.map(({ field, message }) => {
      const label = field === "firstName" ? "First name" : field === "lastName" ? "Last name" : field;
      return `${label} ${message}.`;
    });
    const message = issues?.length ? issues.join(" ") : body?.error?.message;
    throw new AuthRequestError(message || "The request failed. Try again in a moment.", response.status);
  }

  return response;
}

async function readJson<T>(response: Response): Promise<T> {
  try {
    return await response.json();
  } catch {
    throw new Error("TalentFit returned an unexpected response. Try again in a moment.");
  }
}

function jsonPost(details: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
  };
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

export async function verifyEmail(token: string) {
  const response = await authRequest("/verify-email", jsonPost({ token }));
  return readJson<{ message: string }>(response);
}

export async function getSession(signal: AbortSignal) {
  try {
    const response = await authRequest("/session", { signal });
    const { user } = await readJson<{ user: AuthUser }>(response);
    return user;
  } catch (error) {
    if (error instanceof AuthRequestError && error.status === 401) return null;
    throw error;
  }
}

export async function signOut() {
  await authRequest("/logout", { method: "POST" });
}

export function authErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}
