import { isUuid } from "../../shared/uuid.js";

type ValidationIssue = { field: string; message: string };
export type MessagePageCursor = { id: string; timestamp: Date };
export type MessagePagination = { limit: number; cursor: MessagePageCursor | null };

export type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; details: ValidationIssue[] };

const defaultPageSize = 30;
const maximumPageSize = 50;

export function parseMessagePaginationQuery(value: unknown): ParseResult<MessagePagination> {
  if (!isObject(value)) {
    return { success: false, details: [{ field: "query", message: "must be an object" }] };
  }

  const details = Object.keys(value)
    .filter((field) => field !== "limit" && field !== "cursor")
    .map((field) => ({ field, message: "is not allowed" }));

  let limit = defaultPageSize;
  if (value.limit !== undefined) {
    if (typeof value.limit !== "string" || !/^[1-9]\d*$/.test(value.limit)) {
      details.push({ field: "limit", message: "must be a positive integer" });
    } else {
      const parsedLimit = Number(value.limit);
      if (!Number.isSafeInteger(parsedLimit) || parsedLimit > maximumPageSize) {
        details.push({ field: "limit", message: `must be no greater than ${maximumPageSize}` });
      } else {
        limit = parsedLimit;
      }
    }
  }

  let cursor: MessagePageCursor | null = null;
  if (value.cursor !== undefined) {
    cursor = typeof value.cursor === "string" ? decodeMessagePageCursor(value.cursor) : null;
    if (!cursor) {
      details.push({ field: "cursor", message: "must be a valid pagination cursor" });
    }
  }

  return details.length > 0
    ? { success: false, details }
    : { success: true, data: { limit, cursor } };
}

export function encodeMessagePageCursor(cursor: MessagePageCursor): string {
  return Buffer.from(`${cursor.timestamp.toISOString()}|${cursor.id}`).toString("base64url");
}

function decodeMessagePageCursor(value: string): MessagePageCursor | null {
  if (value.length > 128 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const decoded = Buffer.from(value, "base64url").toString("utf8");
  if (Buffer.from(decoded).toString("base64url") !== value) return null;

  const separatorIndex = decoded.indexOf("|");
  if (separatorIndex < 0) return null;
  const timestampValue = decoded.slice(0, separatorIndex);
  const id = decoded.slice(separatorIndex + 1);
  if (!isUuid(id)) return null;

  const timestamp = new Date(timestampValue);
  if (!Number.isFinite(timestamp.getTime()) || timestamp.toISOString() !== timestampValue) return null;
  return { id: id.toLowerCase(), timestamp };
}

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
