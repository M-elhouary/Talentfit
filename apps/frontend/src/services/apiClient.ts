export const apiBasePath = "/api/v1";

type ValidationIssue = { field: string; message: string };

type ErrorBody = {
  error?: {
    message?: string;
    details?: ValidationIssue[];
  };
};

export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number, readonly details: ValidationIssue[] = []) {
    super(message);
  }
}

export function apiError(body: ErrorBody | null, status: number) {
  const issues = body?.error?.details?.map(({ field, message }) => {
    let label = field;
    if (field === "firstName") label = "First name";
    if (field === "lastName") label = "Last name";
    if (field === "newEmail") label = "New email address";
    if (field === "currentPassword") label = "Current password";
    return `${label} ${message}.`;
  });
  const message = issues?.length ? issues.join(" ") : body?.error?.message;
  return new ApiRequestError(message || "The request failed. Try again in a moment.", status, body?.error?.details);
}

export async function apiRequest(path: string, options: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch(apiBasePath + path, {
      ...options,
      credentials: "include",
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error("Could not reach TalentFit. Try again in a moment.");
  }

  if (!response.ok) {
    const body: ErrorBody | null = await response.json().catch(() => null);
    throw apiError(body, response.status);
  }

  return response;
}

export async function readJson<T>(response: Response): Promise<T> {
  try {
    return await response.json();
  } catch {
    throw new Error("TalentFit returned an unexpected response. Try again in a moment.");
  }
}

export function jsonPost(details: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
  };
}

export function requestErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}
