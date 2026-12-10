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
    const emails = Array.from({ length: 5 }, (_, index) =>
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
    ) {
      return prisma.user.create({
        data: {
          email,
          password: "unused-test-password",
          role,
          isActive,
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
        q: "",
        availability: "open",
      });
      assert.deepEqual(availabilityFilter.profiles.map(({ userId }) => userId), [nameAndSkillMatch.id]);
      assert.equal(availabilityFilter.profiles[0]?.availability, "open");
    } finally {
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
  });
}
