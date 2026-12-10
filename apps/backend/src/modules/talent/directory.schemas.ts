export type TalentDirectoryAvailability = "open" | "interviewing";

export type TalentDirectoryQuery = {
  q: string;
  availability: TalentDirectoryAvailability | null;
  limit: number;
  cursor: string | null;
};

export type TalentDirectoryValidationIssue = { field: string; message: string };

export type TalentDirectoryQueryParseResult =
  | { success: true; data: TalentDirectoryQuery }
  | { success: false; details: TalentDirectoryValidationIssue[] };

const allowedQueryFields = new Set(["q", "availability", "limit", "cursor", "view"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const viewValues = new Set(["list", "grid"]);
const defaultLimit = 30;
const maximumLimit = 50;

function isTalentDirectoryAvailability(value: string): value is TalentDirectoryAvailability {
  return value === "open" || value === "interviewing";
}

export function parseTalentDirectoryQuery(value: unknown): TalentDirectoryQueryParseResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false, details: [{ field: "query", message: "must be an object" }] };
  }

  const query = value as Record<string, unknown>;
  const details = Object.keys(query)
    .filter((field) => !allowedQueryFields.has(field))
    .map((field) => ({ field, message: "is not allowed" }));

  let q = "";
  if (query.q !== undefined) {
    if (typeof query.q !== "string") {
      details.push({ field: "q", message: "must be a string" });
    } else if (query.q.length > 120) {
      details.push({ field: "q", message: "must contain no more than 120 characters" });
    } else {
      q = query.q.trim();
    }
  }

  let availability: TalentDirectoryAvailability | null = null;
  if (query.availability !== undefined) {
    if (typeof query.availability !== "string" || !isTalentDirectoryAvailability(query.availability)) {
      details.push({ field: "availability", message: "must be open or interviewing" });
    } else {
      availability = query.availability;
    }
  }

  let limit = defaultLimit;
  if (query.limit !== undefined) {
    if (typeof query.limit !== "string" || !/^[1-9]\d*$/.test(query.limit)) {
      details.push({ field: "limit", message: "must be a positive integer" });
    } else {
      const parsedLimit = Number(query.limit);
      if (!Number.isSafeInteger(parsedLimit) || parsedLimit > maximumLimit) {
        details.push({ field: "limit", message: `must be no greater than ${maximumLimit}` });
      } else {
        limit = parsedLimit;
      }
    }
  }

  let cursor: string | null = null;
  if (query.cursor !== undefined) {
    if (typeof query.cursor !== "string" || !uuidPattern.test(query.cursor)) {
      details.push({ field: "cursor", message: "must be a valid UUID" });
    } else {
      cursor = query.cursor;
    }
  }

  if (query.view !== undefined &&
    (typeof query.view !== "string" || !viewValues.has(query.view))) {
    details.push({ field: "view", message: "must be list or grid" });
  }

  if (details.length > 0) return { success: false, details };
  return { success: true, data: { q, availability, limit, cursor } };
}
