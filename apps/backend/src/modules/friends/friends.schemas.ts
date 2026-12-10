export type FriendRequestValidationIssue = { field: string; message: string };

export type FriendMutationBodyParseResult =
  | { success: true }
  | { success: false; details: FriendRequestValidationIssue[] };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return uuidPattern.test(value);
}

export function parseFriendMutationBody(value: unknown): FriendMutationBodyParseResult {
  if (value === undefined) return { success: true };

  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false, details: [{ field: "body", message: "must be empty" }] };
  }

  const body = value as Record<string, unknown>;
  const details = Object.keys(body)
    .map((field) => ({ field, message: "is not allowed" }));
  if (details.length > 0) return { success: false, details };

  return { success: true };
}
