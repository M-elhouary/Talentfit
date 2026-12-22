import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const publicProfileTestDatabaseUrl = process.env.AUTH_TEST_DATABASE_URL;

if (!publicProfileTestDatabaseUrl) {
  test("public talent profile lookup requires AUTH_TEST_DATABASE_URL", { skip: true }, () => {});
} else {
  const databaseName = decodeURIComponent(new URL(publicProfileTestDatabaseUrl).pathname.slice(1));
  if (!/test/i.test(databaseName)) {
    throw new Error("AUTH_TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
  }

  process.env.DATABASE_URL = publicProfileTestDatabaseUrl;
  const [
    { prisma },
    { PublicTalentProfileNotFoundError, getPublicTalentProfile },
    { deleteTalentResume, uploadTalentResume },
  ] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/talent/public-profile.service.js"),
    import("../src/modules/talent/profile-media.service.js"),
  ]);

  after(async () => {
    await prisma.$disconnect();
  });

  test("public profile reports viewer-specific resume status through upload and removal", async (context) => {
    const emails = Array.from({ length: 4 }, () =>
      `public-profile-${randomUUID()}@example.test`);
    const mediaDirectory = await mkdtemp(join(tmpdir(), "talentfit-public-profile-"));
    const originalMediaDirectory = process.env.MEDIA_STORAGE_DIR;
    process.env.MEDIA_STORAGE_DIR = mediaDirectory;
    context.after(async () => {
      try {
        await prisma.user.deleteMany({ where: { email: { in: emails } } });
      } finally {
        if (originalMediaDirectory === undefined) delete process.env.MEDIA_STORAGE_DIR;
        else process.env.MEDIA_STORAGE_DIR = originalMediaDirectory;
        await rm(mediaDirectory, { recursive: true, force: true });
      }
    });

    async function createUser(
      email: string,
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
          isActive,
          ...(profile ? { studentProfile: { create: profile } } : {}),
        },
        select: { id: true },
      });
    }

    const activeTalent = await createUser(emails[0]!, true, {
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
    });
    const inactiveTalent = await createUser(emails[1]!, false, {
      firstName: "Inactive",
      lastName: "Talent",
    });
    const acceptedFriend = await createUser(emails[2]!, true);
    const otherViewer = await createUser(emails[3]!, true);
    await prisma.friendRequest.create({
      data: {
        requesterId: activeTalent.id,
        recipientId: acceptedFriend.id,
        status: "ACCEPTED",
      },
    });

    assert.equal((await getPublicTalentProfile(activeTalent.id, activeTalent.id)).resumeStatus, "missing");
    assert.equal((await getPublicTalentProfile(activeTalent.id, acceptedFriend.id)).resumeStatus, "missing");
    assert.equal((await getPublicTalentProfile(activeTalent.id, otherViewer.id)).resumeStatus, "restricted");

    const resume = Buffer.from("%PDF-1.7\nresume");
    await uploadTalentResume(activeTalent.id, {
      buffer: resume,
      mimetype: "application/pdf",
      size: resume.length,
    });

    assert.deepEqual(await getPublicTalentProfile(activeTalent.id, acceptedFriend.id), {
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
      resumeStatus: "available",
    });
    assert.equal((await getPublicTalentProfile(activeTalent.id, activeTalent.id)).resumeStatus, "available");
    assert.equal((await getPublicTalentProfile(activeTalent.id, otherViewer.id)).resumeStatus, "restricted");

    await deleteTalentResume(activeTalent.id);
    assert.equal((await getPublicTalentProfile(activeTalent.id, activeTalent.id)).resumeStatus, "missing");
    assert.equal((await getPublicTalentProfile(activeTalent.id, acceptedFriend.id)).resumeStatus, "missing");
    assert.equal((await getPublicTalentProfile(activeTalent.id, otherViewer.id)).resumeStatus, "restricted");

    await assert.rejects(
      getPublicTalentProfile(inactiveTalent.id, activeTalent.id),
      PublicTalentProfileNotFoundError,
    );
    await assert.rejects(
      getPublicTalentProfile(randomUUID(), activeTalent.id),
      PublicTalentProfileNotFoundError,
    );
  });
}
