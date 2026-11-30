import { Router } from "express";
import { CareerPath } from "@prisma/client";
import { prisma } from "../../database/client.js";
import { requireRole } from "../../middleware/auth.js";
import { practiceTopics } from "./practice-topics.js";

export const talentDashboardRouter = Router();
talentDashboardRouter.use(requireRole("TALENT"));
talentDashboardRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

const profileFields = { firstName: true, lastName: true, careerPath: true, skills: true, education: true, bio: true } as const;

function missingProfileFields(profile: { firstName: string; lastName: string; careerPath: string | null; skills: string[]; education: string | null; bio: string | null } | null) {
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

talentDashboardRouter.get("/dashboard", async (req, res) => {
  const user = req.user;
  if (!user) throw new Error("Talent dashboard requires an authenticated user.");
  const [profile, results] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { userId: user.id }, select: profileFields }),
    prisma.talentPracticeSession.groupBy({
      by: ["topicId"],
      where: { userId: user.id },
      _count: { _all: true },
      _sum: { score: true },
      _max: { score: true },
    }),
  ]);
  const progressByTopic = new Map(results.map((result) => [result.topicId, result._max.score ?? 0]));
  const topics = practiceTopics.map(({ id, name, description }) => {
    const progress = progressByTopic.get(id);
    return { id, name, description, progress: progress ?? 0, status: progress === undefined ? "available" : progress === 100 ? "completed" : "in-progress" };
  });
  const completedSessions = results.reduce((sum, result) => sum + result._count._all, 0);
  const scoreTotal = results.reduce((sum, result) => sum + (result._sum.score ?? 0), 0);
  const overallProgress = Math.round(topics.reduce((sum, topic) => sum + topic.progress, 0) / topics.length);
  const { total, missing } = missingProfileFields(profile);

  res.json({
    firstName: profile?.firstName.trim() || null,
    profile: { completion: Math.round(100 * (total - missing.length) / total), missingFields: missing },
    preparation: { completedSessions, averageScore: completedSessions ? Math.round(scoreTotal / completedSessions) : null, overallProgress },
    topics,
  });
});

talentDashboardRouter.get("/profile", async (req, res) => {
  if (!req.user) throw new Error("Talent profile requires an authenticated user.");
  const profile = await prisma.studentProfile.findUnique({ where: { userId: req.user.id }, select: profileFields });
  res.json(profile ?? { firstName: "", lastName: "", careerPath: null, skills: [], education: null, bio: null });
});

talentDashboardRouter.put("/profile", async (req, res) => {
  if (!req.user) throw new Error("Talent profile requires an authenticated user.");
  const { firstName, lastName, careerPath, skills, education, bio } = req.body ?? {};
  if (
    typeof firstName !== "string" || !firstName.trim() || firstName.length > 100 ||
    typeof lastName !== "string" || !lastName.trim() || lastName.length > 100 ||
    !(careerPath === null || Object.values(CareerPath).includes(careerPath)) ||
    !Array.isArray(skills) || skills.length > 20 || skills.some((skill) => typeof skill !== "string" || !skill.trim() || skill.length > 60) ||
    typeof education !== "string" || education.length > 300 || typeof bio !== "string" || bio.length > 1500
  ) {
    res.status(422).json({ error: { message: "Check your name, career path, and profile field lengths." } });
    return;
  }
  const profile = {
    firstName: firstName.trim(), lastName: lastName.trim(), careerPath: careerPath as CareerPath | null,
    skills: [...new Set<string>(skills.map((skill: string) => skill.trim()))], education: education.trim() || null, bio: bio.trim() || null,
  };
  const fields = { ...profile, isComplete: missingProfileFields(profile).missing.length === 0 };
  res.json(await prisma.studentProfile.upsert({
    where: { userId: req.user.id },
    create: { userId: req.user.id, ...fields },
    update: fields,
    select: profileFields,
  }));
});

talentDashboardRouter.get("/practice/:topicId", (req, res) => {
  const topic = practiceTopics.find(({ id }) => id === req.params.topicId);
  if (!topic) {
    res.status(404).json({ error: { message: "This topic is unavailable." } });
    return;
  }
  res.json({ name: topic.name, questions: topic.questions.map(({ prompt, choices }) => ({ prompt, choices })) });
});

talentDashboardRouter.post("/practice/:topicId", async (req, res) => {
  if (!req.user) throw new Error("Practice requires an authenticated Talent.");
  const topic = practiceTopics.find(({ id }) => id === req.params.topicId);
  if (!topic) {
    res.status(404).json({ error: { message: "This topic is unavailable." } });
    return;
  }
  const { attemptId, answers } = req.body ?? {};
  if (
    typeof attemptId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId) ||
    !Array.isArray(answers) || answers.length !== topic.questions.length ||
    topic.questions.some(({ choices }, index) => !Number.isInteger(answers[index]) || answers[index] < 0 || answers[index] >= choices.length)
  ) {
    res.status(422).json({ error: { message: "Choose an answer for each question." } });
    return;
  }
  const review = topic.questions.map(({ answer, explanation }, index) => ({ correct: answer === answers[index], answer, explanation }));
  const score = Math.round(100 * review.filter(({ correct }) => correct).length / review.length);
  const key = { userId: req.user.id, id: attemptId };
  await prisma.talentPracticeSession.createMany({ data: { ...key, topicId: topic.id, score }, skipDuplicates: true });
  const saved = await prisma.talentPracticeSession.findUniqueOrThrow({ where: { userId_id: key } });
  if (saved.topicId !== topic.id || saved.score !== score) {
    res.status(409).json({ error: { message: "This attempt was already submitted. Start another attempt to try again." } });
    return;
  }
  res.json({ score, review });
});
