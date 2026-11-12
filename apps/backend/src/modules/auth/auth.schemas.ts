export type TalentRegistrationInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export type ValidationIssue = {
  field: string;
  message: string;
};

export type TalentRegistrationParseResult =
  | { success: true; data: TalentRegistrationInput }
  | { success: false; details: ValidationIssue[] };

const allowedFields = new Set(["firstName", "lastName", "email", "password"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseTalentRegistrationBody(value: unknown): TalentRegistrationParseResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {
      success: false,
      details: [{ field: "body", message: "must be a JSON object" }],
    };
  }

  const body = value as Record<string, unknown>;
  const details: ValidationIssue[] = [];

  for (const field of Object.keys(body)) {
    if (!allowedFields.has(field)) {
      details.push({ field, message: "is not allowed" });
    }
  }

  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (firstName.length < 1 || firstName.length > 100) {
    details.push({ field: "firstName", message: "must contain 1 to 100 characters" });
  }
  if (lastName.length < 1 || lastName.length > 100) {
    details.push({ field: "lastName", message: "must contain 1 to 100 characters" });
  }
  if (!emailPattern.test(email)) {
    details.push({ field: "email", message: "must be a valid email address" });
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    details.push({ field: "password", message: "must be at least 8 characters and contain a letter and a number" });
  }

  if (details.length > 0) {
    return { success: false, details };
  }

  return {
    success: true,
    data: { firstName, lastName, email, password },
  };
}
