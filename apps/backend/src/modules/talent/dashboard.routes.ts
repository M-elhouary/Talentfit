import { Router } from "express";
import { prisma } from "../../database/client.js";
import { requireRole } from "../../middleware/auth.js";
import {
  getInterviewRolesWithStats,
  getUnderstoodInterviewTopicIds,
} from "../preparation/interview-topics.js";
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
      where: { userId: user.id },
      select: { topicId: true, understood: true, updatedAt: true },
    }),
  ]);
  const { total, missing } = missingProfileFields(profile);
  const understoodTopics = getUnderstoodInterviewTopicIds(reviews);

  res.json({
    firstName: profile?.firstName.trim() || null,
    profile: { completion: Math.round(100 * (total - missing.length) / total), missingFields: missing },
    roles: getInterviewRolesWithStats(new Set(understoodTopics)),
    understoodTopics,
  });
});
