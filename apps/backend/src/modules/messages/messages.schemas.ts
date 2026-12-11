import { isUuid } from "../../shared/uuid.js";

type ValidationIssue = { field: string; message: string };

export type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; details: ValidationIssue[] };

export function parseStartConversationBody(value: unknown): ParseResult<{ participantId: string }> {
  if (!isObject(value)) {
    return { success: false, details: [{ field: "body", message: "must be a JSON object" }] };
  }

  const details = Object.keys(value)
    .filter((field) => field !== "participantId")
    .map((field) => ({ field, message: "is not allowed" }));
  const participantId = value.participantId;
  if (typeof participantId !== "string" || !isUuid(participantId)) {
    details.push({ field: "participantId", message: "must be a valid UUID" });
    return { success: false, details };
  }
  if (details.length > 0) return { success: false, details };

  return { success: true, data: { participantId: participantId.toLowerCase() } };
}

export function parseSendMessageBody(value: unknown): ParseResult<{ body: string }> {
  if (!isObject(value)) {
    return { success: false, details: [{ field: "body", message: "must be a JSON object" }] };
  }

  const details = Object.keys(value)
    .filter((field) => field !== "body")
    .map((field) => ({ field, message: "is not allowed" }));
  const body = value.body;
  if (typeof body !== "string" || body.trim().length === 0 || body.trim().length > 4000) {
    details.push({ field: "body", message: "must contain between 1 and 4000 characters" });
    return { success: false, details };
  }
  if (details.length > 0) return { success: false, details };

  return { success: true, data: { body: body.trim() } };
}

export function parseEmptyMutationBody(value: unknown): ParseResult<Record<string, never>> {
  if (value === undefined) return { success: true, data: {} };
  if (!isObject(value)) {
    return { success: false, details: [{ field: "body", message: "must be empty" }] };
  }

  const details = Object.keys(value).map((field) => ({ field, message: "is not allowed" }));
  return details.length > 0
    ? { success: false, details }
    : { success: true, data: {} };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
