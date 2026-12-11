import { CareerPath } from "@prisma/client";

export type TalentProfileUpdateInput = {
  firstName: string;
  lastName: string;
  careerPath: CareerPath | null;
  skills: string[];
  education: string;
  bio: string;
  title?: string | null;
  location?: string | null;
  experience?: string | null;
  github?: string | null;
  linkedin?: string | null;
  portfolio?: string | null;
  availability?: "open" | "interviewing" | null;
};

export type ProfileValidationIssue = {
  field: string;
  message: string;
};

export type TalentProfileUpdateParseResult =
  | { success: true; data: TalentProfileUpdateInput }
  | { success: false; details: ProfileValidationIssue[] };

const allowedFields = new Set([
  "firstName",
  "lastName",
  "careerPath",
  "skills",
  "education",
  "bio",
  "title",
  "location",
  "experience",
  "github",
  "linkedin",
  "portfolio",
  "availability",
]);

function parseObject(value: unknown):
  | { success: true; body: Record<string, unknown> }
  | { success: false; details: ProfileValidationIssue[] } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {
      success: false,
      details: [{ field: "body", message: "must be a JSON object" }],
    };
  }

  return { success: true, body: value as Record<string, unknown> };
}

function isCareerPath(value: unknown): value is CareerPath {
  return typeof value === "string" && Object.values(CareerPath).some((careerPath) => careerPath === value);
}

function parseOptionalTextField(
  body: Record<string, unknown>,
  field: string,
  maxLength: number,
  details: ProfileValidationIssue[],
): string | null | undefined {
  if (!Object.hasOwn(body, field)) {
    return undefined;
  }

  const value = body[field];
  if (value === null) {
    return null;
  }
  if (typeof value !== "string") {
    details.push({ field, message: "must be a string or null" });
    return null;
  }

  const normalized = value.trim();
  if (normalized.length > maxLength) {
    details.push({ field, message: `must contain no more than ${maxLength} characters` });
  }
  return normalized || null;
}

function parseOptionalUrlField(
  body: Record<string, unknown>,
  field: string,
  details: ProfileValidationIssue[],
): string | null | undefined {
  const value = parseOptionalTextField(body, field, 2048, details);
  if (typeof value !== "string") {
    return value;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    details.push({ field, message: "must be an absolute HTTP or HTTPS URL" });
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    details.push({ field, message: "must be an HTTP or HTTPS URL without credentials" });
  }
  return value;
}

export function parseTalentProfileUpdateBody(value: unknown): TalentProfileUpdateParseResult {
  const parsedObject = parseObject(value);
  if (!parsedObject.success) {
    return { success: false, details: parsedObject.details };
  }

  const { body } = parsedObject;
  const details = Object.keys(body)
    .filter((field) => !allowedFields.has(field))
    .map((field) => ({ field, message: "is not allowed" }));

  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
  const education = typeof body.education === "string" ? body.education.trim() : "";
  const bio = typeof body.bio === "string" ? body.bio.trim() : "";
  const title = parseOptionalTextField(body, "title", 100, details);
  const location = parseOptionalTextField(body, "location", 100, details);
  const experience = parseOptionalTextField(body, "experience", 100, details);
  const github = parseOptionalUrlField(body, "github", details);
  const linkedin = parseOptionalUrlField(body, "linkedin", details);
  const portfolio = parseOptionalUrlField(body, "portfolio", details);
  let availability: TalentProfileUpdateInput["availability"];
  if (Object.hasOwn(body, "availability")) {
    if (body.availability === null) {
      availability = null;
    } else if (body.availability === "open" || body.availability === "interviewing") {
      availability = body.availability;
    } else {
      details.push({ field: "availability", message: "must be open, interviewing, or null" });
    }
  }

  if (firstName.length < 1 || firstName.length > 100) {
    details.push({ field: "firstName", message: "must contain 1 to 100 characters" });
  }
  if (lastName.length < 1 || lastName.length > 100) {
    details.push({ field: "lastName", message: "must contain 1 to 100 characters" });
  }

  const careerPath = body.careerPath === null
    ? null
    : isCareerPath(body.careerPath) ? body.careerPath : null;
  if (careerPath === null && body.careerPath !== null) {
    details.push({ field: "careerPath", message: "must be a valid career path or null" });
  }

  const skills: string[] = [];
  if (!Array.isArray(body.skills)) {
    details.push({ field: "skills", message: "must be an array of strings" });
  } else {
    if (body.skills.length > 20) {
      details.push({ field: "skills", message: "must contain no more than 20 skills" });
    }

    let hasInvalidSkill = false;
    for (const candidate of body.skills.slice(0, 20)) {
      const skill: unknown = candidate;
      if (typeof skill !== "string" || !skill.trim()) {
        hasInvalidSkill = true;
      } else if (skill.trim().length > 60) {
        hasInvalidSkill = true;
      } else {
        skills.push(skill.trim());
      }
    }
    if (hasInvalidSkill) {
      details.push({ field: "skills", message: "must contain non-empty strings of at most 60 characters" });
    }
  }

  if (typeof body.education !== "string" || education.length > 300) {
    details.push({ field: "education", message: "must be a string of at most 300 characters" });
  }
  if (typeof body.bio !== "string" || bio.length > 1500) {
    details.push({ field: "bio", message: "must be a string of at most 1500 characters" });
  }

  if (details.length > 0) {
    return { success: false, details };
  }

  return {
    success: true,
    data: {
      firstName,
      lastName,
      careerPath,
      skills: [...new Set(skills)],
      education,
      bio,
      ...(title !== undefined ? { title } : {}),
      ...(location !== undefined ? { location } : {}),
      ...(experience !== undefined ? { experience } : {}),
      ...(github !== undefined ? { github } : {}),
      ...(linkedin !== undefined ? { linkedin } : {}),
      ...(portfolio !== undefined ? { portfolio } : {}),
      ...(availability !== undefined ? { availability } : {}),
    },
  };
}
