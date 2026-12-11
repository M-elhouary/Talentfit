import { Prisma } from "@prisma/client";
import { prisma } from "../../database/client.js";
import type { TalentDirectoryAvailability } from "./directory.schemas.js";

export type TalentDirectoryRecord = {
  userId: string;
  firstName: string;
  lastName: string;
  professionalTitle: string | null;
  availability: string | null;
  location: string | null;
  skills: string[];
  avatarPath: string | null;
};

export async function searchTalentDirectoryRecords(input: {
  currentUserId: string;
  q: string;
  availability: TalentDirectoryAvailability | null;
  limit: number;
  cursor: string | null;
}): Promise<TalentDirectoryRecord[]> {
  const searchClause = input.q
    ? Prisma.sql`AND position(lower(${input.q}) in lower(concat_ws(
        ' ',
        profile.first_name,
        profile.last_name,
        profile.location,
        array_to_string(profile.skills, ' ')
      ))) > 0`
    : Prisma.empty;
  const availabilityClause = input.availability
    ? Prisma.sql`AND profile.availability = ${input.availability}`
    : Prisma.empty;
  const cursorClause = input.cursor
    ? Prisma.sql`AND profile.user_id > ${input.cursor}::uuid`
    : Prisma.empty;

  return prisma.$queryRaw<TalentDirectoryRecord[]>(Prisma.sql`
    SELECT
      profile.user_id AS "userId",
      profile.first_name AS "firstName",
      profile.last_name AS "lastName",
      profile.professional_title AS "professionalTitle",
      profile.availability AS "availability",
      profile.location AS "location",
      profile.skills AS "skills",
      profile.avatar_path AS "avatarPath"
    FROM student_profiles AS profile
    INNER JOIN users AS account ON account.id = profile.user_id
    WHERE account.role = 'TALENT'
      AND account.is_active = TRUE
      AND profile.user_id <> ${input.currentUserId}::uuid
      ${searchClause}
      ${availabilityClause}
      ${cursorClause}
    ORDER BY profile.user_id ASC
    LIMIT ${input.limit + 1}
  `);
}
