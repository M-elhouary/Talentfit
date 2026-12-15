import { apiRequest, jsonPost, readJson } from "./apiClient";

export type PracticeQuestions = { name: string; questions: { prompt: string; choices: string[] }[] };

export type PracticeResult = { score: number; review: { correct: boolean; answer: number; explanation: string }[] };

export async function getPracticeQuestions(topicId: string, signal: AbortSignal) {
  return readJson<PracticeQuestions>(await apiRequest(`/talent/practice/${encodeURIComponent(topicId)}`, { signal, cache: "no-store" }));
}

export async function submitPractice(topicId: string, attemptId: string, answers: number[]) {
  return readJson<PracticeResult>(await apiRequest(`/talent/practice/${encodeURIComponent(topicId)}`, jsonPost({ attemptId, answers })));
}

export type InterviewTopic = { id: string; name: string; description: string; hasQuiz: boolean };

export type InterviewRole = { id: string; name: string; topics: InterviewTopic[] };

export type TrainingMessage = {
  id: string;
  author: "talent" | "mentor";
  text: string;
  time: string;
  grounded?: boolean;
  sources?: { title: string; section: string | null }[];
};

const interviewPath = "/interview/topics";

const interviewTopicPath = (id: string) => `${interviewPath}/${encodeURIComponent(id)}`;

export async function getInterviewTopics(signal: AbortSignal) {
  return readJson<{ roles: InterviewRole[]; understoodTopics: string[] }>(
    await apiRequest(interviewPath, { signal, cache: "no-store" }),
  );
}

export async function getTopicTraining(id: string, role: string | null, signal: AbortSignal) {
  const query = role ? `?${new URLSearchParams({ role })}` : "";
  return readJson<{ topic: InterviewTopic; roleId: string; roleName: string; understood: boolean; messages: TrainingMessage[] }>(
    await apiRequest(`${interviewTopicPath(id)}/training${query}`, { signal, cache: "no-store" }),
  );
}

export async function sendTrainingMessage(topicId: string, role: string, question: string, id: string) {
  return readJson<{ messages: TrainingMessage[] }>(
    await apiRequest(`${interviewTopicPath(topicId)}/training/messages`, jsonPost({ role, question, id })),
  );
}

export async function setTopicUnderstood(id: string, understood: boolean) {
  return readJson<{ understood: boolean }>(
    await apiRequest(`${interviewTopicPath(id)}/status`, { ...jsonPost({ understood }), method: "PATCH" }),
  );
}
