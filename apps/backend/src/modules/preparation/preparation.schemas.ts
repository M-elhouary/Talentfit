export type TopicStatusBodyParseResult =
  | { success: true; understood: boolean }
  | { success: false; details: { field: string; message: string }[] };

export type TrainingMessageParseResult =
  | { success: true; data: { role: string; question: string; id: string } }
  | { success: false; details: { field: string; message: string }[] };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseTopicStatusBody(value: unknown): TopicStatusBodyParseResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false, details: [{ field: "body", message: "must be a JSON object" }] };
  }

  const body = value as Record<string, unknown>;
  const details = Object.keys(body)
    .filter((field) => field !== "understood")
    .map((field) => ({ field, message: "is not allowed" }));
  const understood = body.understood;
  if (typeof understood !== "boolean") {
    details.push({ field: "understood", message: "must be a boolean" });
    return { success: false, details };
  }
  if (details.length > 0) return { success: false, details };

  return { success: true, understood };
}

export function parseTrainingMessageBody(value: unknown): TrainingMessageParseResult {
  if (!isObject(value)) {
    return { success: false, details: [{ field: "body", message: "must be a JSON object" }] };
  }

  const details = Object.keys(value)
    .filter((field) => field !== "role" && field !== "question" && field !== "id")
    .map((field) => ({ field, message: "is not allowed" }));

  const role = value.role;
  const question = value.question;
  const id = value.id;
  if (typeof role !== "string" || role.trim().length < 1 || role.trim().length > 100) {
    details.push({ field: "role", message: "must be a non-empty string of at most 100 characters" });
  }
  if (typeof question !== "string" || question.trim().length < 1 || question.trim().length > 4000) {
    details.push({ field: "question", message: "must be a non-empty string of at most 4000 characters" });
  }
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    details.push({ field: "id", message: "must be a valid UUID" });
  }
  if (details.length > 0) return { success: false, details };
  if (typeof role !== "string" || typeof question !== "string" || typeof id !== "string") {
    return { success: false, details: [{ field: "body", message: "must contain valid role, question, and id fields" }] };
  }

  return {
    success: true,
    data: { role: role.trim(), question: question.trim(), id: id.toLowerCase() },
  };
}
