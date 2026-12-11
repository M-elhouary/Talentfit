import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import type { UserRole } from "@prisma/client";

const publicProfileTestDatabaseUrl = process.env.AUTH_TEST_DATABASE_URL;

if (!publicProfileTestDatabaseUrl) {
  test("public talent profile lookup requires AUTH_TEST_DATABASE_URL", { skip: true }, () => {});
} else {
  const databaseName = decodeURIComponent(new URL(publicProfileTestDatabaseUrl).pathname.slice(1));
  if (!/test/i.test(databaseName)) {
    throw new Error("AUTH_TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
  }

  process.env.DATABASE_URL = publicProfileTestDatabaseUrl;
  const [{ prisma }, { PublicTalentProfileNotFoundError, getPublicTalentProfile }] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/talent/public-profile.service.js"),
  ]);

  after(async () => {
    await prisma.$disconnect();
  });

  test("public profile lookup returns safe data only for active Talent accounts", async () => {
    const emails = Array.from({ length: 3 }, () =>
      `public-profile-${randomUUID()}@example.test`);

    async function createUser(
      email: string,
      role: UserRole,
      isActive: boolean,
      profile?: {
        firstName: string;
        lastName: string;
        professionalTitle?: string;
        availability?: string;
        location?: string;
        bio?: string;
        skills?: string[];
        experience?: string;
        education?: string;
        githubUrl?: string;
        linkedinUrl?: string;
        avatarPath?: string;
        resumePath?: string;
      },
    ) {
      return prisma.user.create({
        data: {
          email,
          password: "unused-test-password",
          role,
          isActive,
          ...(profile ? { studentProfile: { create: profile } } : {}),
        },
        select: { id: true },
      });
    }

    try {
      const activeTalent = await createUser(emails[0]!, "TALENT", true, {
        firstName: "Ada",
        lastName: "Lovelace",
        professionalTitle: "Engineer",
        availability: "interviewing",
        location: "London",
        bio: "Analytical engine enthusiast",
        skills: ["TypeScript", "PostgreSQL"],
        experience: "Senior",
        education: "University",
        githubUrl: "https://github.com/ada",
        linkedinUrl: "https://www.linkedin.com/in/ada",
        avatarPath: "/private/avatar.png",
        resumePath: "/private/resume.pdf",
      });
      const inactiveTalent = await createUser(emails[1]!, "TALENT", false, {
        firstName: "Inactive",
        lastName: "Talent",
      });
      const admin = await createUser(emails[2]!, "ADMIN", true, {
        firstName: "Admin",
        lastName: "User",
      });

      assert.deepEqual(await getPublicTalentProfile(activeTalent.id), {
        name: "Ada Lovelace",
        title: "Engineer",
        availability: "Interviewing",
        location: "London",
        about: "Analytical engine enthusiast",
        skills: ["TypeScript", "PostgreSQL"],
        experience: "Senior",
        education: "University",
        github: "https://github.com/ada",
        linkedin: "https://www.linkedin.com/in/ada",
        avatarUrl: `/api/v1/talent/profiles/${activeTalent.id}/avatar`,
      });

      await assert.rejects(
        getPublicTalentProfile(inactiveTalent.id),
        PublicTalentProfileNotFoundError,
      );
      await assert.rejects(
        getPublicTalentProfile(admin.id),
        PublicTalentProfileNotFoundError,
      );
      await assert.rejects(
        getPublicTalentProfile(randomUUID()),
        PublicTalentProfileNotFoundError,
      );
    } finally {
      await prisma.user.deleteMany({ where: { email: { in: emails } } });
    }
  });
}
