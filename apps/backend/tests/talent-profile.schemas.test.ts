import assert from "node:assert/strict";
import { test } from "node:test";
import { parseTalentProfileUpdateBody } from "../src/modules/talent/profile.schemas.js";

const validProfile = {
  firstName: "Ada",
  lastName: "Lovelace",
  careerPath: "BACKEND",
  skills: ["TypeScript"],
  education: "Mathematics",
  bio: "Engineer and mathematician.",
};

test("profile update parser trims valid values and accepts the form limits", () => {
  const result = parseTalentProfileUpdateBody({
    firstName: ` ${"A".repeat(100)} `,
    lastName: " Lovelace ",
    careerPath: null,
    skills: Array.from({ length: 20 }, (_, index) => `${String(index).padStart(2, "0")}${"x".repeat(58)}`),
    education: "E".repeat(300),
    bio: "B".repeat(1500),
  });

  assert.equal(result.success, true);
  if (!result.success) return;

  assert.equal(result.data.firstName.length, 100);
  assert.equal(result.data.lastName, "Lovelace");
  assert.equal(result.data.careerPath, null);
  assert.equal(result.data.skills.length, 20);
  assert.equal(result.data.skills[0].length, 60);
  assert.equal(result.data.education.length, 300);
  assert.equal(result.data.bio.length, 1500);
});

test("profile update parser rejects unknown fields and invalid types", () => {
  const unknownField = parseTalentProfileUpdateBody({ ...validProfile, isComplete: true });
  assert.equal(unknownField.success, false);
  if (!unknownField.success) {
    assert.ok(unknownField.details.some((issue) => issue.field === "isComplete"));
  }

  const invalidTypes = parseTalentProfileUpdateBody({
    ...validProfile,
    firstName: 42,
    careerPath: "INVALID",
    skills: ["TypeScript", false],
  });
  assert.equal(invalidTypes.success, false);
  if (!invalidTypes.success) {
    assert.ok(invalidTypes.details.some((issue) => issue.field === "firstName"));
    assert.ok(invalidTypes.details.some((issue) => issue.field === "careerPath"));
    assert.ok(invalidTypes.details.some((issue) => issue.field === "skills"));
  }
});

test("profile update parser rejects values outside the form limits", () => {
  const result = parseTalentProfileUpdateBody({
    ...validProfile,
    firstName: "A".repeat(101),
    lastName: "L".repeat(101),
    skills: [...Array.from({ length: 21 }, () => "Skill"), "S".repeat(61)],
    education: "E".repeat(301),
    bio: "B".repeat(1501),
  });

  assert.equal(result.success, false);
  if (!result.success) {
    for (const field of ["firstName", "lastName", "skills", "education", "bio"]) {
      assert.ok(result.details.some((issue) => issue.field === field), `expected validation issue for ${field}`);
    }
  }
});

test("profile update parser rejects non-object request bodies", () => {
  for (const body of [null, [], "profile"]) {
    assert.equal(parseTalentProfileUpdateBody(body).success, false);
  }
});
