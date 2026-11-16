import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { after, test } from "node:test";
import {
  parseCompanyRegistrationBody,
  parseLoginBody,
  parseTalentRegistrationBody,
} from "../src/modules/auth/auth.schemas.js";

function uniqueEmail(): string {
  return `auth-test-${randomUUID()}@example.test`;
}

test("registration validators normalize fields and reject invalid or unknown input", () => {
  const talent = parseTalentRegistrationBody({
    firstName: " Ada ",
    lastName: " Lovelace ",
    email: " ADA@EXAMPLE.TEST ",
    password: "StrongPass123",
  });
  assert.deepEqual(talent, {
    success: true,
    data: {
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.test",
      password: "StrongPass123",
    },
  });

  const company = parseCompanyRegistrationBody({
    companyName: " Demo Corp ",
    contactName: " Grace Hopper ",
    email: " GRACE@EXAMPLE.TEST ",
    password: "StrongPass123",
  });
  assert.deepEqual(company, {
    success: true,
    data: {
      companyName: "Demo Corp",
      contactName: "Grace Hopper",
      email: "grace@example.test",
      password: "StrongPass123",
    },
  });

  const invalidTalent = parseTalentRegistrationBody({
    firstName: " ",
    lastName: "Lovelace",
    email: "not-an-email",
    password: "weak",
    careerPath: "BACKEND",
  });
  assert.equal(invalidTalent.success, false);
  if (!invalidTalent.success) {
    assert.ok(invalidTalent.details.some(issue => issue.field === "careerPath"));
  }

  assert.equal(parseCompanyRegistrationBody({
    companyName: " ",
    contactName: "Grace",
    email: "grace@example.test",
    password: "StrongPass123",
  }).success, false);
  assert.equal(parseLoginBody({ email: " USER@EXAMPLE.TEST ", password: " password " }).success, true);
  assert.equal(parseLoginBody({ email: "user@example.test", password: "" }).success, false);
});

const authTestDatabaseUrl = process.env.AUTH_TEST_DATABASE_URL;

if (!authTestDatabaseUrl) {
  test("database-backed auth tests require AUTH_TEST_DATABASE_URL", { skip: true }, () => {});
} else {
  const testDatabaseName = decodeURIComponent(new URL(authTestDatabaseUrl).pathname.slice(1));
  if (!/test/i.test(testDatabaseName)) {
    throw new Error("AUTH_TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
  }

  process.env.DATABASE_URL = authTestDatabaseUrl;

  const [{ prisma }, authRepository, authService] = await Promise.all([
    import("../src/database/client.js"),
    import("../src/modules/auth/auth.repository.js"),
    import("../src/modules/auth/auth.service.js"),
  ]);
  const { createCompanyAccount, createTalentAccount } = authRepository;
  const {
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    registerCompany,
    registerTalent,
    signIn,
  } = authService;

  after(async () => {
    await prisma.$disconnect();
  });

  test("Talent and Company registration atomically persist profiles and hashed sessions", async (context) => {
    const talentEmail = uniqueEmail();
    const companyEmail = uniqueEmail();
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email: { in: [talentEmail, companyEmail] } } });
    });

    const parsedTalent = parseTalentRegistrationBody({
      firstName: "Ada",
      lastName: "Lovelace",
      email: talentEmail,
      password: "StrongPass123",
    });
    const parsedCompany = parseCompanyRegistrationBody({
      companyName: `Company ${randomUUID()}`,
      contactName: "Grace Hopper",
      email: companyEmail,
      password: "StrongPass123",
    });
    assert.equal(parsedTalent.success, true);
    assert.equal(parsedCompany.success, true);
    if (!parsedTalent.success || !parsedCompany.success) return;

    const talentResult = await registerTalent(parsedTalent.data);
    const talent = await prisma.user.findUniqueOrThrow({
      where: { id: talentResult.user.id },
      include: { studentProfile: true, sessions: true, emailVerificationTokens: true },
    });
    assert.equal(talent.role, "TALENT");
    assert.equal(talent.studentProfile?.firstName, "Ada");
    assert.equal(talent.studentProfile?.lastName, "Lovelace");
    assert.equal(talent.studentProfile?.careerPath, null);
    assert.equal(talent.sessions.length, 1);
    assert.equal(talent.emailVerificationTokens.length, 1);
    assert.equal(
      talent.emailVerificationTokens[0].tokenHash,
      createHash("sha256").update(talentResult.verificationToken).digest("hex"),
    );
    assert.ok(talent.emailVerificationTokens[0].expiresAt > new Date());
    assert.ok(talent.emailVerificationTokens[0].expiresAt.getTime() <= Date.now() + 24 * 60 * 60 * 1000);
    assert.equal(
      talent.sessions[0].token,
      createHash("sha256").update(talentResult.sessionToken).digest("hex"),
    );
    assert.match(talent.password, /^scrypt\$[0-9a-f]+\$[0-9a-f]{128}$/i);
    assert.notEqual(talent.password, "StrongPass123");

    const companyResult = await registerCompany(parsedCompany.data);
    const company = await prisma.user.findUniqueOrThrow({
      where: { id: companyResult.user.id },
      include: { companyProfile: true, sessions: true, emailVerificationTokens: true },
    });
    assert.equal(company.role, "COMPANY");
    assert.equal(company.companyProfile?.companyName, parsedCompany.data.companyName);
    assert.equal(company.companyProfile?.contactName, "Grace Hopper");
    assert.equal(company.companyProfile?.verificationStatus, "PENDING");
    assert.equal(company.sessions.length, 1);
    assert.equal(company.emailVerificationTokens.length, 1);
    assert.equal(
      company.emailVerificationTokens[0].tokenHash,
      createHash("sha256").update(companyResult.verificationToken).digest("hex"),
    );
    assert.ok(company.emailVerificationTokens[0].expiresAt > new Date());
    assert.ok(company.emailVerificationTokens[0].expiresAt.getTime() <= Date.now() + 24 * 60 * 60 * 1000);
    assert.equal(
      company.sessions[0].token,
      createHash("sha256").update(companyResult.sessionToken).digest("hex"),
    );
  });

  test("duplicate normalized email is rejected without creating a second account", async (context) => {
    const email = uniqueEmail();
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email } });
    });

    const first = parseTalentRegistrationBody({
      firstName: "Ada",
      lastName: "Lovelace",
      email: ` ${email.toUpperCase()} `,
      password: "StrongPass123",
    });
    const duplicate = parseCompanyRegistrationBody({
      companyName: "Duplicate Company",
      contactName: "Grace Hopper",
      email: email.toUpperCase(),
      password: "StrongPass123",
    });
    assert.equal(first.success, true);
    assert.equal(duplicate.success, true);
    if (!first.success || !duplicate.success) return;

    await registerTalent(first.data);
    await assert.rejects(registerCompany(duplicate.data), EmailAlreadyRegisteredError);
    assert.equal(await prisma.user.count({ where: { email } }), 1);
    assert.equal(await prisma.companyProfile.count({ where: { user: { email } } }), 0);
    assert.equal(await prisma.session.count({ where: { user: { email } } }), 1);
  });

  test("sign-in verifies passwords, updates lastLoginAt, and rejects inactive accounts", async (context) => {
    const email = uniqueEmail();
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email } });
    });

    const input = parseTalentRegistrationBody({
      firstName: "Test",
      lastName: "User",
      email,
      password: "StrongPass123",
    });
    assert.equal(input.success, true);
    if (!input.success) return;

    const registered = await registerTalent(input.data);
    const beforeLogin = await prisma.user.findUniqueOrThrow({ where: { id: registered.user.id } });
    assert.equal(beforeLogin.lastLoginAt, null);

    await assert.rejects(signIn({ email, password: "WrongPass123" }), InvalidCredentialsError);
    await assert.rejects(signIn({ email: uniqueEmail(), password: "WrongPass123" }), InvalidCredentialsError);

    const login = await signIn({ email, password: "StrongPass123" });
    assert.deepEqual(login.user, registered.user);
    const afterLogin = await prisma.user.findUniqueOrThrow({
      where: { id: registered.user.id },
      include: { sessions: true },
    });
    assert.ok(afterLogin.lastLoginAt instanceof Date);
    assert.equal(afterLogin.sessions.length, 2);
    assert.ok(afterLogin.sessions.some(session =>
      session.token === createHash("sha256").update(login.sessionToken).digest("hex"),
    ));

    await prisma.user.update({ where: { id: registered.user.id }, data: { isActive: false } });
    await assert.rejects(signIn({ email, password: "StrongPass123" }), InvalidCredentialsError);
  });

  test("failed nested account/profile/session creation leaves no partial records", async (context) => {
    const anchorEmail = uniqueEmail();
    const talentEmail = uniqueEmail();
    const companyEmail = uniqueEmail();
    const talentFirstName = `Rollback-${randomUUID()}`;
    const companyName = `Rollback-${randomUUID()}`;
    context.after(async () => {
      await prisma.user.deleteMany({ where: { email: { in: [anchorEmail, talentEmail, companyEmail] } } });
    });

    const anchorInput = parseTalentRegistrationBody({
      firstName: "Anchor",
      lastName: "Session",
      email: anchorEmail,
      password: "StrongPass123",
    });
    assert.equal(anchorInput.success, true);
    if (!anchorInput.success) return;

    const anchor = await registerTalent(anchorInput.data);
    const existingSessionHash = createHash("sha256").update(anchor.sessionToken).digest("hex");
    const sessionExpiresAt = new Date(Date.now() + 60_000);

    await assert.rejects(createTalentAccount({
      firstName: talentFirstName,
      lastName: "Rollback",
      email: talentEmail,
      passwordHash: "test-hash",
      sessionTokenHash: existingSessionHash,
      sessionExpiresAt,
      verificationTokenHash: createHash("sha256").update(randomUUID()).digest("hex"),
      verificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    }));
    await assert.rejects(createCompanyAccount({
      companyName,
      contactName: "Rollback",
      email: companyEmail,
      passwordHash: "test-hash",
      sessionTokenHash: existingSessionHash,
      sessionExpiresAt,
      verificationTokenHash: createHash("sha256").update(randomUUID()).digest("hex"),
      verificationTokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    }));

    assert.equal(await prisma.user.findUnique({ where: { email: talentEmail } }), null);
    assert.equal(await prisma.user.findUnique({ where: { email: companyEmail } }), null);
    assert.equal(await prisma.studentProfile.count({ where: { firstName: talentFirstName } }), 0);
    assert.equal(await prisma.companyProfile.count({ where: { companyName } }), 0);
    assert.equal(await prisma.session.count({ where: { token: existingSessionHash } }), 1);
  });
}
