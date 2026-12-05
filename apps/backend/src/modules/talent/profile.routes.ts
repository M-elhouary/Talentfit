import { Router } from "express";
import { prisma } from "../../database/client.js";
import { requireRole } from "../../middleware/auth.js";
import { missingProfileFields, profileFields } from "./profile.shared.js";
import { parseTalentProfileUpdateBody } from "./profile.schemas.js";

export const talentProfileRouter = Router();

const profileRoute = talentProfileRouter.route("/profile");

profileRoute.all(requireRole("TALENT"), (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

profileRoute.get(async (req, res) => {
  if (!req.user) throw new Error("Talent profile requires an authenticated user.");
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: req.user.id },
    select: profileFields,
  });
  res.json(profile ?? { firstName: "", lastName: "", careerPath: null, skills: [], education: null, bio: null });
});

profileRoute.put(async (req, res) => {
  if (!req.user) throw new Error("Talent profile requires an authenticated user.");
  const parsedBody = parseTalentProfileUpdateBody(req.body);
  if (!parsedBody.success) {
    res.status(422).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is invalid.",
        requestId: res.locals.requestId,
        details: parsedBody.details,
      },
    });
    return;
  }

  const profile = parsedBody.data;
  const fields = {
    ...profile,
    education: profile.education || null,
    bio: profile.bio || null,
    isComplete: missingProfileFields(profile).missing.length === 0,
  };
  res.json(await prisma.studentProfile.upsert({
    where: { userId: req.user.id },
    create: { userId: req.user.id, ...fields },
    update: fields,
    select: profileFields,
  }));
});
