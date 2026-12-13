import { searchTalentDirectoryRecords } from "./directory.repository.js";
import type { TalentDirectoryQuery } from "./directory.schemas.js";
import { talentAvatarUrl } from "./profile.shared.js";

export async function searchTalentDirectory(currentUserId: string, query: TalentDirectoryQuery) {
  const { records, totalCount } = await searchTalentDirectoryRecords({
    currentUserId,
    ...query,
  });
  const hasMore = records.length > query.limit;
  const page = records.slice(0, query.limit);

  return {
    profiles: page.map((profile) => ({
      userId: profile.userId,
      firstName: profile.firstName,
      lastName: profile.lastName,
      professionalTitle: profile.professionalTitle ?? "",
      location: profile.location ?? "",
      skills: profile.skills ?? [],
      avatarUrl: profile.avatarPath ? talentAvatarUrl(profile.userId) : null,
      ...(profile.availability === "open" || profile.availability === "interviewing"
        ? { availability: profile.availability }
        : {}),
    })),
    nextCursor: hasMore ? page.at(-1)?.userId ?? null : null,
    totalCount,
  };
}
