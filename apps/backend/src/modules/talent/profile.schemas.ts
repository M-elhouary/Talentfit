import { CareerPath } from "@prisma/client";

export type TalentProfileUpdateInput = {
  firstName: string;
  lastName: string;
  careerPath: CareerPath | null;
  skills: string[];
  education: string;
  bio: string;
};

export type ProfileValidationIssue = {
  field: string;
  message: string;
};

export type TalentProfileUpdateParseResult =
  | { success: true; data: TalentProfileUpdateInput }
  | { success: false; details: ProfileValidationIssue[] };

const allowedFields = new Set(["firstName", "lastName", "careerPath", "skills", "education", "bio"]);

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
    },
  };
}
