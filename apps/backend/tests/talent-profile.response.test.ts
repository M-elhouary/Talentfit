import assert from "node:assert/strict";
import { test } from "node:test";
import { CareerPath } from "@prisma/client";
import { toTalentProfileResponse } from "../src/modules/talent/profile.service.js";

test("profile response contains only frontend fields and normalizes empty values", () => {
  const record = {
    id: "profile-id",
    userId: "user-id",
    firstName: "Ada",
    lastName: "Lovelace",
    careerPath: CareerPath.BACKEND,
    skills: [],
    education: "  ",
    bio: "",
    professionalTitle: " Senior Engineer ",
    location: " London ",
    experience: "",
    githubUrl: " https://github.com/ada ",
    linkedinUrl: null,
    portfolioUrl: "  ",
    availability: "open",
    avatarPath: null,
    resumePath: null,
  };

  assert.deepEqual(toTalentProfileResponse(record), {
    firstName: "Ada",
    lastName: "Lovelace",
    careerPath: CareerPath.BACKEND,
    skills: [],
    education: null,
    bio: null,
    title: "Senior Engineer",
    location: "London",
    experience: null,
    github: "https://github.com/ada",
    linkedin: null,
    portfolio: null,
    availability: "open",
    avatarUrl: null,
    resumeStatus: "missing",
  });

  assert.equal(toTalentProfileResponse({ ...record, resumePath: "resume.pdf" }).resumeStatus, "available");
});
