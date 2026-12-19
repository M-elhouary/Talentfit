import type { InterviewRole, InterviewTopic } from "../../services/interviewApi";
import { additionalBackendTopics, localInterviewRoles } from "../InterviewPreparation/interviewTopics";
import { talentRoutes } from "../../layouts/talentNavigation";

type PreparationRole = {
  id: string;
  name: string;
  topics: InterviewTopic[] | null;
};

export function getPreparationRoles(serverRoles: InterviewRole[]): PreparationRole[] {
  // Full-Stack and the extra Backend topics belong to the legacy checklist.
  const roles = serverRoles.filter((role) => role.id !== "full-stack").map((role) => ({
    ...role,
    topics: role.id === "backend"
      ? role.topics.filter((topic) => !additionalBackendTopics.some(({ id }) => id === topic.id))
      : role.topics,
  }));

  const existingRoles = localInterviewRoles.map((role) =>
    roles.find(({ id }) => id === role.id) ?? { id: role.id, name: role.name, topics: null },
  );
  const newRoles = roles.filter((role) => !localInterviewRoles.some(({ id }) => id === role.id));
  return [...existingRoles, ...newRoles];
}

export function getPreparationStats(roles: PreparationRole[], understoodTopics: string[], selectedRoleId: string) {
  const selectedRole = roles.find(({ id }) => id === selectedRoleId);
  if (selectedRole?.topics === null) return null;

  const topics = selectedRole ? selectedRole.topics ?? [] : roles.flatMap((role) => role.topics ?? []);
  const topicIds = new Set(topics.map(({ id }) => id));
  const reviewedIds = new Set(understoodTopics);
  const availableCount = topicIds.size;
  const reviewedCount = [...topicIds].filter((id) => reviewedIds.has(id)).length;

  return {
    availableCount,
    reviewedCount,
    remainingCount: availableCount - reviewedCount,
    progress: availableCount > 0 ? Math.round(reviewedCount / availableCount * 100) : null,
  };
}

export function getPreparationPath(roleId: string) {
  const supported = localInterviewRoles.some(({ id }) => id === roleId);
  return supported ? `${talentRoutes.interview}?role=${encodeURIComponent(roleId)}` : talentRoutes.interview;
}
