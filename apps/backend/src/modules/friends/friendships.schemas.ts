export type FriendRequestValidationIssue = { field: string; message: string };

export type FriendRequestBodyParseResult =
  | { success: true; data: { recipientId: string } }
  | { success: false; details: FriendRequestValidationIssue[] };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return uuidPattern.test(value);
}

export function parseFriendRequestBody(value: unknown): FriendRequestBodyParseResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false, details: [{ field: "body", message: "must be a JSON object" }] };
  }

  const body = value as Record<string, unknown>;
  const recipientId = body.recipientId;
  const details = Object.keys(body)
    .filter((field) => field !== "recipientId")
    .map((field) => ({ field, message: "is not allowed" }));

  if (typeof recipientId !== "string" || !isUuid(recipientId)) {
    return {
      success: false,
      details: [...details, { field: "recipientId", message: "must be a valid user ID" }],
    };
  }
  if (details.length > 0) return { success: false, details };

  return { success: true, data: { recipientId } };
}
