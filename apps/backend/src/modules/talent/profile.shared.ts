export const profileFields = {
  userId: true,
  firstName: true,
  lastName: true,
  careerPath: true,
  skills: true,
  education: true,
  bio: true,
  professionalTitle: true,
  location: true,
  experience: true,
  githubUrl: true,
  linkedinUrl: true,
  portfolioUrl: true,
  availability: true,
  avatarPath: true,
  resumePath: true,
} as const;

export function talentAvatarUrl(userId: string): string {
  return `/api/v1/talent/profiles/${userId}/avatar`;
}

export function missingProfileFields(profile: {
  firstName: string;
  lastName: string;
  careerPath: string | null;
  skills: string[];
  education: string | null;
  bio: string | null;
} | null) {
  const fields = [
    ["First name", profile?.firstName.trim()],
    ["Last name", profile?.lastName.trim()],
    ["Career path", profile?.careerPath],
    ["Technical skills", profile?.skills.some((skill) => skill.trim())],
    ["Education", profile?.education?.trim()],
    ["Biography", profile?.bio?.trim()],
  ] as const;
  return { total: fields.length, missing: fields.filter(([, value]) => !value).map(([label]) => label) };
}
