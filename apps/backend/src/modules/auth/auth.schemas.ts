export type TalentRegistrationInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export type CompanyRegistrationInput = {
  companyName: string;
  contactName: string;
  email: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type VerifyEmailInput = {
  token: string;
};

export type ForgotPasswordInput = {
  email: string;
};

export type ResetPasswordInput = {
  token: string;
  newPassword: string;
};

export type ValidationIssue = {
  field: string;
  message: string;
};

export type TalentRegistrationParseResult =
  | { success: true; data: TalentRegistrationInput }
  | { success: false; details: ValidationIssue[] };

export type CompanyRegistrationParseResult =
  | { success: true; data: CompanyRegistrationInput }
  | { success: false; details: ValidationIssue[] };

export type LoginParseResult =
  | { success: true; data: LoginInput }
  | { success: false; details: ValidationIssue[] };

export type VerifyEmailParseResult =
  | { success: true; data: VerifyEmailInput }
  | { success: false; details: ValidationIssue[] };

export type ForgotPasswordParseResult =
  | { success: true; data: ForgotPasswordInput }
  | { success: false; details: ValidationIssue[] };

export type ResetPasswordParseResult =
  | { success: true; data: ResetPasswordInput }
  | { success: false; details: ValidationIssue[] };

const talentFields = new Set(["firstName", "lastName", "email", "password"]);
const companyFields = new Set(["companyName", "contactName", "email", "password"]);
const loginFields = new Set(["email", "password"]);
const verifyEmailFields = new Set(["token"]);
const forgotPasswordFields = new Set(["email"]);
const resetPasswordFields = new Set(["token", "newPassword"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseRegistrationObject(value: unknown):
  | { success: true; body: Record<string, unknown> }
  | { success: false; details: ValidationIssue[] } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {
      success: false,
      details: [{ field: "body", message: "must be a JSON object" }],
    };
  }

  return { success: true, body: value as Record<string, unknown> };
}

function validateAllowedFields(body: Record<string, unknown>, allowedFields: Set<string>): ValidationIssue[] {
  return Object.keys(body)
    .filter(field => !allowedFields.has(field))
    .map(field => ({ field, message: "is not allowed" }));
}

function validateEmailAndPassword(email: string, password: string): ValidationIssue[] {
  const details: ValidationIssue[] = [];

  if (!emailPattern.test(email)) {
    details.push({ field: "email", message: "must be a valid email address" });
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    details.push({ field: "password", message: "must be at least 8 characters and contain a letter and a number" });
  }

  return details;
}

export function parseTalentRegistrationBody(value: unknown): TalentRegistrationParseResult {
  const parsedObject = parseRegistrationObject(value);
  if (!parsedObject.success) {
    return {
      success: false,
      details: parsedObject.details,
    };
  }

  const body = parsedObject.body;
  const details = validateAllowedFields(body, talentFields);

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
  details.push(...validateEmailAndPassword(email, password));

  if (details.length > 0) {
    return { success: false, details };
  }

  return {
    success: true,
    data: { firstName, lastName, email, password },
  };
}

export function parseCompanyRegistrationBody(value: unknown): CompanyRegistrationParseResult {
  const parsedObject = parseRegistrationObject(value);
  if (!parsedObject.success) {
    return {
      success: false,
      details: parsedObject.details,
    };
  }

  const body = parsedObject.body;
  const details = validateAllowedFields(body, companyFields);
  const companyName = typeof body.companyName === "string" ? body.companyName.trim() : "";
  const contactName = typeof body.contactName === "string" ? body.contactName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (companyName.length < 1 || companyName.length > 100) {
    details.push({ field: "companyName", message: "must contain 1 to 100 characters" });
  }
  if (contactName.length < 1 || contactName.length > 100) {
    details.push({ field: "contactName", message: "must contain 1 to 100 characters" });
  }
  details.push(...validateEmailAndPassword(email, password));

  if (details.length > 0) {
    return { success: false, details };
  }

  return {
    success: true,
    data: { companyName, contactName, email, password },
  };
}

export function parseLoginBody(value: unknown): LoginParseResult {
  const parsedObject = parseRegistrationObject(value);
  if (!parsedObject.success) {
    return {
      success: false,
      details: parsedObject.details,
    };
  }

  const body = parsedObject.body;
  const details = validateAllowedFields(body, loginFields);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!emailPattern.test(email)) {
    details.push({ field: "email", message: "must be a valid email address" });
  }
  if (password.length === 0) {
    details.push({ field: "password", message: "is required" });
  }

  if (details.length > 0) {
    return { success: false, details };
  }

  return {
    success: true,
    data: { email, password },
  };
}

export function parseVerifyEmailBody(value: unknown): VerifyEmailParseResult {
  const parsedObject = parseRegistrationObject(value);
  if (!parsedObject.success) {
    return {
      success: false,
      details: parsedObject.details,
    };
  }

  const body = parsedObject.body;
  const details = validateAllowedFields(body, verifyEmailFields);
  const token = typeof body.token === "string" ? body.token : "";

  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    details.push({ field: "token", message: "must be a valid verification token" });
  }

  if (details.length > 0) {
    return { success: false, details };
  }

  return { success: true, data: { token } };
}

export function parseForgotPasswordBody(value: unknown): ForgotPasswordParseResult {
  const parsedObject = parseRegistrationObject(value);
  if (!parsedObject.success) {
    return {
      success: false,
      details: parsedObject.details,
    };
  }

  const body = parsedObject.body;
  const details = validateAllowedFields(body, forgotPasswordFields);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!emailPattern.test(email)) {
    details.push({ field: "email", message: "must be a valid email address" });
  }

  if (details.length > 0) {
    return { success: false, details };
  }

  return { success: true, data: { email } };
}

export function parseResetPasswordBody(value: unknown): ResetPasswordParseResult {
  const parsedObject = parseRegistrationObject(value);
  if (!parsedObject.success) {
    return {
      success: false,
      details: parsedObject.details,
    };
  }

  const body = parsedObject.body;
  const details = validateAllowedFields(body, resetPasswordFields);
  const token = typeof body.token === "string" ? body.token.trim() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (token.length === 0 || token.length > 4096) {
    details.push({ field: "token", message: "must be a valid reset token" });
  }
  if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    details.push({
      field: "newPassword",
      message: "must be at least 8 characters and contain an uppercase letter and a number",
    });
  }

  if (details.length > 0) {
    return { success: false, details };
  }

  return { success: true, data: { token, newPassword } };
}
