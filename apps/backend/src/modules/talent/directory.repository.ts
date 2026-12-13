import { Prisma } from "@prisma/client";
import { prisma } from "../../database/client.js";
import type {
  TalentDirectoryAvailability,
  TalentDirectorySort,
} from "./directory.schemas.js";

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

function directorySort(sort: TalentDirectorySort | null) {
  switch (sort) {
    case "newest":
      return {
        key: Prisma.sql`"createdAt"`,
        direction: "DESC" as const,
        orderBy: Prisma.sql`matching."createdAt" DESC, matching."userId" ASC`,
      };
    case "oldest":
      return {
        key: Prisma.sql`"createdAt"`,
        direction: "ASC" as const,
        orderBy: Prisma.sql`matching."createdAt" ASC, matching."userId" ASC`,
      };
    case "name_desc":
      return {
        key: Prisma.sql`"sortName"`,
        direction: "DESC" as const,
        orderBy: Prisma.sql`matching."sortName" DESC, matching."userId" ASC`,
      };
    case "name_asc":
      return {
        key: Prisma.sql`"sortName"`,
        direction: "ASC" as const,
        orderBy: Prisma.sql`matching."sortName" ASC, matching."userId" ASC`,
      };
    default:
      return {
        key: null,
        direction: "ASC" as const,
        orderBy: Prisma.sql`matching."userId" ASC`,
      };
  }
}

export async function searchTalentDirectoryRecords(input: {
  currentUserId: string;
  q: string;
  availability: TalentDirectoryAvailability | null;
  sort: TalentDirectorySort | null;
  limit: number;
  cursor: string | null;
}): Promise<{ records: TalentDirectoryRecord[]; totalCount: number }> {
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
  const matchingSource = Prisma.sql`
    FROM student_profiles AS profile
    INNER JOIN users AS account ON account.id = profile.user_id
    WHERE account.role = 'TALENT'
      AND account.is_active = TRUE
      AND profile.user_id <> ${input.currentUserId}::uuid
      ${searchClause}
      ${availabilityClause}
  `;
  const sort = directorySort(input.sort);
  const cursorCte = input.cursor && sort.key
    ? Prisma.sql`,
      cursor_record AS (
        SELECT
          cursor_account.created_at AS "createdAt",
          lower(concat_ws(' ', cursor_profile.first_name, cursor_profile.last_name)) AS "sortName"
        FROM student_profiles AS cursor_profile
        INNER JOIN users AS cursor_account ON cursor_account.id = cursor_profile.user_id
        WHERE cursor_profile.user_id = ${input.cursor}::uuid
      )`
    : Prisma.empty;
  const cursorClause = !input.cursor
    ? Prisma.empty
    : sort.key
      ? Prisma.sql`AND (
          matching.${sort.key} ${sort.direction === "DESC" ? Prisma.sql`<` : Prisma.sql`>`} cursor_record.${sort.key}
          OR (
            matching.${sort.key} = cursor_record.${sort.key}
            AND matching."userId" > ${input.cursor}::uuid
          )
        )`
      : Prisma.sql`AND matching."userId" > ${input.cursor}::uuid`;
  const cursorJoin = input.cursor && sort.key
    ? Prisma.sql`CROSS JOIN cursor_record`
    : Prisma.empty;

  const [records, countRows] = await Promise.all([
    prisma.$queryRaw<TalentDirectoryRecord[]>(Prisma.sql`
      WITH matching AS (
        SELECT
          profile.user_id AS "userId",
          profile.first_name AS "firstName",
          profile.last_name AS "lastName",
          profile.professional_title AS "professionalTitle",
          profile.availability AS "availability",
          profile.location AS "location",
          profile.skills AS "skills",
          profile.avatar_path AS "avatarPath",
          account.created_at AS "createdAt",
          lower(concat_ws(' ', profile.first_name, profile.last_name)) AS "sortName"
        ${matchingSource}
      )
      ${cursorCte}
      SELECT
        matching."userId",
        matching."firstName",
        matching."lastName",
        matching."professionalTitle",
        matching."availability",
        matching."location",
        matching."skills",
        matching."avatarPath"
      FROM matching
      ${cursorJoin}
      WHERE TRUE
        ${cursorClause}
      ORDER BY ${sort.orderBy}
      LIMIT ${input.limit + 1}
    `),
    prisma.$queryRaw<{ totalCount: number }[]>(Prisma.sql`
      SELECT count(*)::int AS "totalCount"
      ${matchingSource}
    `),
  ]);

  return { records, totalCount: countRows[0]?.totalCount ?? 0 };
}
