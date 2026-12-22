import type { InterviewRole } from "../../services/interviewApi";
import { getRoleStats, interviewTopicId } from "../InterviewPreparation/interviewTopics";
import { talentRoutes } from "../../layouts/talentNavigation";

// Calculates total, reviewed and remaining topics for a role or all roles.
export function getPreparationStats(roles: InterviewRole[], understoodTopics: string[], selectedRoleId: string) {
  const selectedRole = roles.find(({ id }) => id === selectedRoleId);
  const selectedRoles = selectedRole ? [selectedRole] : roles;
  const roleStats = selectedRoles.map((role) => getRoleStats(role, understoodTopics));
  const topicIds = new Set(selectedRoles.flatMap((role) => role.topics.map(({ id }) => interviewTopicId(id))));
  const total = roleStats.reduce((count, stats) => count + stats.totalTopics, 0);
  const reviewedIds = new Set(understoodTopics.map(interviewTopicId));
  const availableCount = topicIds.size;
  const reviewedCount = total === availableCount
    ? roleStats.reduce((count, stats) => count + stats.understoodTopics, 0)
    : [...topicIds].filter((id) => reviewedIds.has(id)).length;
  const progress = availableCount > 0
    ? (selectedRole ? roleStats[0].percentage : Math.round(reviewedCount / availableCount * 100))
    : null;

  return {
    availableCount,
    reviewedCount,
    remainingCount: availableCount - reviewedCount,
    progress,
  };
}

// Builds the preparation URL for the selected role.
export function getPreparationPath(roleId: string) {
  return roleId ? `${talentRoutes.interview}?role=${encodeURIComponent(roleId)}` : talentRoutes.interview;
}
