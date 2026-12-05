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
  };

  assert.deepEqual(toTalentProfileResponse(record), {
    firstName: "Ada",
    lastName: "Lovelace",
    careerPath: CareerPath.BACKEND,
    skills: [],
    education: null,
    bio: null,
  });
});
