import { apiRequest, jsonPost, readJson } from "./apiClient";

export type InterviewTopic = { id: string; name: string; description: string };

export type InterviewRoleStats = { understoodTopics: number; totalTopics: number; percentage: number };
export type InterviewRole = { id: string; name: string; topics: InterviewTopic[]; stats?: InterviewRoleStats };

export type TrainingMessage = {
  id: string;
  author: "talent" | "mentor";
  text: string;
  time: string;
  grounded?: boolean;
  sources?: { title: string; section: string | null }[];
};

const interviewPath = "/interview/topics";

// Builds the API path for a specific interview topic.
const interviewTopicPath = (id: string) => `${interviewPath}/${encodeURIComponent(id)}`;

// Loads the interview roles, topics and reviewed topic IDs.
export async function getInterviewTopics(signal: AbortSignal) {
  return readJson<{ roles: InterviewRole[]; understoodTopics: string[] }>(
    await apiRequest(interviewPath, { signal, cache: "no-store" }),
  );
}

// Loads training information for a topic and role.
export async function getTopicTraining(id: string, role: string | null, signal: AbortSignal) {
  const query = role ? `?${new URLSearchParams({ role })}` : "";
  return readJson<{ topic: InterviewTopic; roleId: string; roleName: string; understood: boolean; messages: TrainingMessage[] }>(
    await apiRequest(`${interviewTopicPath(id)}/training${query}`, { signal, cache: "no-store" }),
  );
}

// Sends a question to the Atlas training endpoint.
export async function sendTrainingMessage(topicId: string, role: string, question: string, id: string) {
  return readJson<{ messages: TrainingMessage[] }>(
    await apiRequest(`${interviewTopicPath(topicId)}/training/messages`, jsonPost({ role, question, id })),
  );
}

// Saves whether an interview topic is marked as reviewed.
export async function setTopicUnderstood(id: string, understood: boolean) {
  return readJson<{ understood: boolean }>(
    await apiRequest(`${interviewTopicPath(id)}/status`, { ...jsonPost({ understood }), method: "PATCH" }),
  );
}
