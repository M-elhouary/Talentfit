import { Router } from "express";
import { prisma } from "../../database/client.js";
import { requireRole } from "../../middleware/auth.js";
import { getInterviewRoles } from "../preparation/interview-topics.js";
import { missingProfileFields, profileFields } from "./profile.shared.js";

export const talentDashboardRouter = Router();
talentDashboardRouter.use(requireRole("TALENT"));
talentDashboardRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

talentDashboardRouter.get("/dashboard", async (req, res) => {
  const user = req.user;
  if (!user) throw new Error("Talent dashboard requires an authenticated user.");
  const [profile, reviews] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { userId: user.id }, select: profileFields }),
    prisma.interviewTopicReview.findMany({
      where: { userId: user.id, understood: true },
      select: { topicId: true },
    }),
  ]);
  const { total, missing } = missingProfileFields(profile);

  res.json({
    firstName: profile?.firstName.trim() || null,
    profile: { completion: Math.round(100 * (total - missing.length) / total), missingFields: missing },
    roles: getInterviewRoles(),
    understoodTopics: reviews.map(({ topicId }) => topicId),
  });
});
