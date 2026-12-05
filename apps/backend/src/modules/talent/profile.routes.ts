import { CareerPath } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../../database/client.js";
import { requireRole } from "../../middleware/auth.js";
import { missingProfileFields, profileFields } from "./profile.shared.js";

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
  const { firstName, lastName, careerPath, skills, education, bio } = req.body ?? {};
  if (
    typeof firstName !== "string" || !firstName.trim() || firstName.length > 100 ||
    typeof lastName !== "string" || !lastName.trim() || lastName.length > 100 ||
    !(careerPath === null || Object.values(CareerPath).includes(careerPath)) ||
    !Array.isArray(skills) || skills.length > 20 || skills.some((skill) => typeof skill !== "string" || !skill.trim() || skill.length > 60) ||
    typeof education !== "string" || education.length > 300 ||
    typeof bio !== "string" || bio.length > 1500
  ) {
    res.status(422).json({ error: { message: "Check your name, career path, and profile field lengths." } });
    return;
  }

  const profile = {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    careerPath: careerPath as CareerPath | null,
    skills: [...new Set<string>(skills.map((skill: string) => skill.trim()))],
    education: education.trim() || null,
    bio: bio.trim() || null,
  };
  const fields = { ...profile, isComplete: missingProfileFields(profile).missing.length === 0 };
  res.json(await prisma.studentProfile.upsert({
    where: { userId: req.user.id },
    create: { userId: req.user.id, ...fields },
    update: fields,
    select: profileFields,
  }));
});
