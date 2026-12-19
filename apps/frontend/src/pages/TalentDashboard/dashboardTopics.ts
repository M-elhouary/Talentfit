import type { InterviewTopic } from "../../services/interviewApi";
import type { TalentDashboardData } from "../../services/talentApi";
import { getInterviewCatalog } from "../InterviewPreparation/interviewTopics";

export type Topic = InterviewTopic & {
  roleId: string;
  reviewed: boolean;
};

export function getDashboardTopics(data: TalentDashboardData) {
  const catalog = getInterviewCatalog(data.roles);
  const reviewed = new Set(data.understoodTopics);
  const topics = catalog.flatMap((role) => {
    const serverRole = data.roles.find(({ id }) => id === role.id);
    if (!serverRole) return [];
    return role.topics.flatMap(({ id }) => {
      const topic = serverRole.topics.find((item) => item.id === id);
      return topic ? [{ ...topic, roleId: serverRole.id, reviewed: reviewed.has(topic.id) }] : [];
    });
  });

  return { topics };
}
