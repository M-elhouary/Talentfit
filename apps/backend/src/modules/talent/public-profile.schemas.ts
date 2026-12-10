import { isUuid } from "../../shared/uuid.js";

export type PublicProfilePathParseResult =
  | { success: true; userId: string }
  | { success: false; details: { field: string; message: string }[] };

export function parsePublicProfileUserId(value: unknown): PublicProfilePathParseResult {
  if (!isUuid(value)) {
    return {
      success: false,
      details: [{ field: "userId", message: "must be a valid UUID" }],
    };
  }

  return { success: true, userId: value };
}
