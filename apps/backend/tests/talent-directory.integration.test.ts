import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import type { UserRole } from "@prisma/client";
import type { TalentDirectoryQuery } from "../src/modules/talent/directory.schemas.js";

const directoryTestDatabaseUrl = process.env.AUTH_TEST_DATABASE_URL;

if (!directoryTestDatabaseUrl) {
  test("talent directory search requires AUTH_TEST_DATABASE_URL", { skip: true }, () => {});
} else {
  const databaseName = decodeURIComponent(new URL(directoryTestDatabaseUrl).pathname.slice(1));
  if (!/test/i.test(databaseName)) {
    throw new Error("AUTH_TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
  }

  process.env.DATABASE_URL = directoryTestDatabaseUrl;
  const [{ prisma }, { searchTalentDirectory }] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/talent/directory.service.js"),
  ]);

  after(async () => {
    await prisma.$disconnect();
  });

  test("directory search matches public profile fields, filters users, and paginates", async () => {
    const marker = randomUUID().replaceAll("-", "");
    const sortMarker = randomUUID().replaceAll("-", "");
    const emails = Array.from({ length: 8 }, (_, index) =>
      `directory-${marker}-${index}@example.test`);

    async function createUser(
      email: string,
      role: UserRole,
      isActive: boolean,
      profile: {
        firstName: string;
        lastName: string;
        professionalTitle?: string;
        availability?: string;
        location?: string;
        skills?: string[];
      },
      createdAt?: Date,
    ) {
      return prisma.user.create({
        data: {
          email,
          password: "unused-test-password",
          role,
          isActive,
          ...(createdAt ? { createdAt } : {}),
          studentProfile: { create: profile },
        },
        select: { id: true },
      });
    }

    try {
      const currentUser = await createUser(emails[0]!, "TALENT", true, {
        firstName: "Current",
        lastName: marker,
      });
      const nameAndSkillMatch = await createUser(emails[1]!, "TALENT", true, {
        firstName: "Ada",
        lastName: `Lovelace${marker}`,
        professionalTitle: "Engineer",
        availability: "open",
        skills: ["JavaScript"],
      });
      const locationMatch = await createUser(emails[2]!, "TALENT", true, {
        firstName: "Grace",
        lastName: "Hopper",
        availability: "interviewing",
        location: `Metro${marker}`,
      });
      const sortCandidates = [
        {
          firstName: "Ada",
          lastName: "Alpha",
          createdAt: new Date("2022-01-01T00:00:00.000Z"),
        },
        {
          firstName: "Ava",
          lastName: "Beta",
          createdAt: new Date("2023-01-01T00:00:00.000Z"),
        },
        {
          firstName: "Zoe",
          lastName: "Zulu",
          createdAt: new Date("2023-01-01T00:00:00.000Z"),
        },
      ];
      const sortCandidateUsers = await Promise.all(sortCandidates.map((candidate, index) =>
        createUser(emails[index + 5]!, "TALENT", true, {
          firstName: candidate.firstName,
          lastName: candidate.lastName,
          availability: "open",
          location: `${sortMarker}sortonly`,
        }, candidate.createdAt)));
      await createUser(emails[3]!, "TALENT", false, {
        firstName: "Inactive",
        lastName: marker,
        availability: "open",
      });
      await createUser(emails[4]!, "ADMIN", true, {
        firstName: "Administrator",
        lastName: marker,
        availability: "open",
      });

      const baseQuery: Omit<TalentDirectoryQuery, "q"> = {
        availability: null,
        sort: null,
        limit: 1,
        cursor: null,
      };
      const firstPage = await searchTalentDirectory(currentUser.id, {
        ...baseQuery,
        q: marker.toUpperCase(),
      });
      assert.equal(firstPage.profiles.length, 1);
      assert.ok(firstPage.nextCursor);
      assert.notEqual(firstPage.profiles[0]?.userId, currentUser.id);

      const secondPage = await searchTalentDirectory(currentUser.id, {
        ...baseQuery,
        q: marker.toUpperCase(),
        cursor: firstPage.nextCursor,
      });
      assert.equal(secondPage.profiles.length, 1);
      assert.equal(secondPage.nextCursor, null);
      assert.deepEqual(
        new Set([firstPage.profiles[0]?.userId, secondPage.profiles[0]?.userId]),
        new Set([nameAndSkillMatch.id, locationMatch.id]),
      );

      const skillMatch = await searchTalentDirectory(currentUser.id, {
        ...baseQuery,
        q: "script",
      });
      assert.deepEqual(skillMatch.profiles.map(({ userId }) => userId), [nameAndSkillMatch.id]);

      const locationSearch = await searchTalentDirectory(currentUser.id, {
        ...baseQuery,
        q: "metro",
      });
      assert.deepEqual(locationSearch.profiles.map(({ userId }) => userId), [locationMatch.id]);

      const availabilityFilter = await searchTalentDirectory(currentUser.id, {
        ...baseQuery,
        q: "script",
        availability: "open",
      });
      assert.deepEqual(availabilityFilter.profiles.map(({ userId }) => userId), [nameAndSkillMatch.id]);
      assert.equal(availabilityFilter.profiles[0]?.availability, "open");

      const filteredBaseQuery: Omit<TalentDirectoryQuery, "q" | "cursor" | "sort"> = {
        availability: "open",
        limit: 1,
      };
      const filteredIds = sortCandidateUsers.map(({ id }) => id);
      const expectedOrders = {
        newest: sortCandidateUsers
          .map((user, index) => ({ id: user.id, ...sortCandidates[index]! }))
          .sort((left, right) =>
            right.createdAt.getTime() - left.createdAt.getTime() || left.id.localeCompare(right.id))
          .map(({ id }) => id),
        oldest: sortCandidateUsers
          .map((user, index) => ({ id: user.id, ...sortCandidates[index]! }))
          .sort((left, right) =>
            left.createdAt.getTime() - right.createdAt.getTime() || left.id.localeCompare(right.id))
          .map(({ id }) => id),
        name_asc: sortCandidateUsers
          .map((user, index) => ({ id: user.id, ...sortCandidates[index]! }))
          .sort((left, right) =>
            `${left.firstName} ${left.lastName}`.localeCompare(`${right.firstName} ${right.lastName}`)
              || left.id.localeCompare(right.id))
          .map(({ id }) => id),
        name_desc: sortCandidateUsers
          .map((user, index) => ({ id: user.id, ...sortCandidates[index]! }))
          .sort((left, right) =>
            `${right.firstName} ${right.lastName}`.localeCompare(`${left.firstName} ${left.lastName}`)
              || left.id.localeCompare(right.id))
          .map(({ id }) => id),
      };
      assert.equal(filteredIds.length, 3);

      for (const sort of ["newest", "oldest", "name_asc", "name_desc"] as const) {
        const expectedIds = expectedOrders[sort];
        const actualIds: string[] = [];
        let cursor: string | null = null;
        let totalCount = 0;
        do {
          const page = await searchTalentDirectory(currentUser.id, {
            ...filteredBaseQuery,
            q: `${sortMarker}sortonly`.toUpperCase(),
            sort,
            cursor,
          });
          actualIds.push(...page.profiles.map(({ userId }) => userId));
          totalCount = page.totalCount;
          cursor = page.nextCursor;
        } while (cursor);

        assert.deepEqual(actualIds, expectedIds, `${sort} order across cursor pages`);
        assert.equal(new Set(actualIds).size, expectedIds.length, `${sort} has no duplicates`);
        assert.equal(totalCount, expectedIds.length);
      }

      const defaultOrder = await searchTalentDirectory(currentUser.id, {
        ...filteredBaseQuery,
        q: `${sortMarker}sortonly`.toUpperCase(),
        sort: null,
        limit: 10,
        cursor: null,
      });
      assert.deepEqual(defaultOrder.profiles.map(({ userId }) => userId), [...filteredIds].sort());
      assert.equal(defaultOrder.totalCount, filteredIds.length);
    } finally {
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
  });
}
