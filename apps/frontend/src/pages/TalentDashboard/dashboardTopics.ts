import type { InterviewTopic } from "../../services/interviewApi";
import type { TalentDashboardData } from "../../services/talentApi";
import { getInterviewCatalog } from "../InterviewPreparation/interviewTopics";
import { styles } from "./dashboardStyles";

export type Topic = InterviewTopic & {
  roleId: string;
  roleName: string;
  reviewed: boolean;
  started: boolean;
};

type MeaningfulTopicState = "not-started" | "in-progress" | "reviewed";

export const topicStates: Record<MeaningfulTopicState, { label: string; action: string; color: string }> = {
  "not-started": { label: "Not reviewed", action: "Start", color: "bg-inset text-muted" },
  "in-progress": { label: "In Progress", action: "Continue with Atlas", color: styles.active },
  reviewed: { label: "Reviewed", action: "Revisit Topic", color: styles.success },
};

export function getDashboardTopics(data: TalentDashboardData) {
  const catalog = getInterviewCatalog(data.roles);
  const reviewed = new Set(data.understoodTopics);
  const started = new Set(data.aiMentor?.topicsStarted ?? []);

  const topics = catalog.flatMap((role) => {
    const supported = new Set(data.roles.find(({ id }) => id === role.id)?.topics.map(({ id }) => id) ?? []);
    return role.topics.filter(({ id }) => supported.has(id)).map((topic) => ({
      ...topic,
      roleId: role.id,
      roleName: role.name,
      reviewed: reviewed.has(topic.id),
      started: started.has(topic.id),
    }));
  });

  return { topics, totalTopics: catalog.reduce((total, role) => total + role.topics.length, 0) };
}

export function getTopicState(topic: Topic): MeaningfulTopicState {
  if (topic.reviewed) return "reviewed";
  if (topic.started) return "in-progress";
  return "not-started";
}

export function getNextTopic(topics: Topic[]) {
  return topics.find((topic) => topic.started && !topic.reviewed)
    ?? topics.find((topic) => !topic.reviewed)
    ?? topics[0];
}
