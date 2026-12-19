import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getInterviewRoles,
  getInterviewRolesWithStats,
  getInterviewTopicLookupIds,
  interviewTopicIds,
  normalizeInterviewRoleId,
  normalizeInterviewTopicId,
} from "../src/modules/preparation/interview-topics.js";

test("preparation catalog contains only the four AI document roles", () => {
  assert.deepEqual(getInterviewRoles().map(({ id }) => id), [
    "backend",
    "devops",
    "frontend",
    "rh-interview",
  ]);
  assert.deepEqual(getInterviewRoles().map(({ topics }) => topics.length), [11, 13, 12, 11]);
  assert.equal(interviewTopicIds.has("data-structures"), false);
  assert.equal(interviewTopicIds.has("algorithms"), false);
});

test("legacy identifiers map to canonical AI document identifiers", () => {
  assert.equal(normalizeInterviewRoleId("junior-devops"), "devops");
  assert.equal(normalizeInterviewTopicId("sql"), "databases-sql");
  assert.deepEqual(getInterviewTopicLookupIds("databases-sql"), ["databases-sql", "sql"]);
  assert.equal(normalizeInterviewTopicId("data-structures"), "data-structures");
  assert.equal(normalizeInterviewTopicId("constructor"), "constructor");
});

test("per-role statistics are calculated from the user's understood topics", () => {
  const roles = getInterviewRolesWithStats(new Set(["databases-sql", "ci-cd"]));
  assert.deepEqual(roles.find(({ id }) => id === "backend")?.stats, {
    understoodTopics: 1,
    totalTopics: 11,
    percentage: 9,
  });
  assert.deepEqual(roles.find(({ id }) => id === "devops")?.stats, {
    understoodTopics: 1,
    totalTopics: 13,
    percentage: 8,
  });
});
