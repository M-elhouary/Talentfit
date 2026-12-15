import type { TalentDashboardData } from "../../services/talentApi";
import { styles } from "./dashboardStyles";

export type Topic = TalentDashboardData["topics"][number];
type MeaningfulTopicState = "not-started" | "in-progress" | "practiced" | "reviewed";

export const topicStates: Record<MeaningfulTopicState, { label: string; action: string; color: string }> = {
  "not-started": { label: "Not Started", action: "Open AI Mentor", color: "bg-inset text-muted" },
  "in-progress": { label: "In Progress", action: "Continue AI Mentor", color: styles.active },
  practiced: { label: "Practiced", action: "Practice Again", color: styles.active },
  reviewed: { label: "Reviewed", action: "Revisit Topic", color: styles.success },
};

export function getTopicState(topic: Topic, reviewed: boolean): MeaningfulTopicState {
  if (reviewed) return "reviewed";
  if (topic.status === "in-progress") return "in-progress";
  if (topic.status === "completed") return "practiced";
  return "not-started";
}

export function getNextTopic(topics: Topic[], understoodTopics: string[]) {
  const inProgress = topics.find((topic) => getTopicState(topic, understoodTopics.includes(topic.id)) === "in-progress");
  if (inProgress) return inProgress;

  const notStarted = topics.find((topic) => getTopicState(topic, understoodTopics.includes(topic.id)) === "not-started");
  if (notStarted) return notStarted;

  const practiced = topics.find((topic) => getTopicState(topic, understoodTopics.includes(topic.id)) === "practiced");
  if (practiced) return practiced;

  return topics[0];
}
