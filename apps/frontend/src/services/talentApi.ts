import { apiRequest, readJson } from "./apiClient";
import { getInterviewTopics, type InterviewRole } from "./interviewApi";
import type { ProfileAvailability } from "./profileApi";

export type TalentDashboardData = {
  firstName: string | null;
  profile: { completion: number; missingFields: string[] };
  roles: InterviewRole[];
  understoodTopics: string[];
  aiMentor?: {
    sessionsCompleted: number;
    topicsStarted: string[];
    latestFeedback?: { topicId: string; topicName: string; summary: string; createdAt: string } | null;
    weakConcepts?: string[];
    recommendedTopicId?: string | null;
  };
};

export async function getTalentDashboard(signal: AbortSignal) {
  const response = await apiRequest("/talent/dashboard", { signal, cache: "no-store" });
  const data = await readJson<TalentDashboardData>(response);
  if (!data || typeof data !== "object") throw new Error("TalentFit returned an invalid dashboard response.");

  // Older deployments expose the review catalog through the interview endpoint.
  const { roles, understoodTopics } = Array.isArray(data.roles) && Array.isArray(data.understoodTopics)
    ? data : await getInterviewTopics(signal);

  if (!Array.isArray(roles) || !Array.isArray(understoodTopics) ||
    !roles.every((role) => role && typeof role.id === "string" && role.id.trim() &&
      (role.name == null || typeof role.name === "string") && Array.isArray(role.topics) &&
      role.topics.every((topic) => topic && typeof topic.id === "string" && topic.id.trim() &&
        typeof topic.name === "string" && (topic.description == null || typeof topic.description === "string"))) ||
    new Set(roles.map(({ id }) => id)).size !== roles.length ||
    !understoodTopics.every((id) => typeof id === "string")) {
    throw new Error("Learning progress data is incomplete. Please try again.");
  }
  const catalog = roles.map((role) => ({
    ...role,
    name: role.name?.trim() || role.id,
    topics: role.topics.map((topic) => ({ ...topic, description: topic.description ?? "" })),
  }));
  return { ...data, roles: catalog, understoodTopics };
}

export type TalentDirectorySort = "newest" | "oldest" | "name_asc" | "name_desc";

export type TalentDirectoryPage = {
  profiles: {
    userId: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null;
    professionalTitle: string;
    availability?: ProfileAvailability;
    location: string;
    skills: string[];
  }[];
  nextCursor: string | null;
  totalCount?: number;
};

export async function searchTalentDirectory(
  filters: { query: string; availability: ProfileAvailability | ""; sort: TalentDirectorySort | null; cursor: string | null },
  signal: AbortSignal,
) {
  const params = new URLSearchParams();
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.query) params.set("q", filters.query);
  if (filters.availability) params.set("availability", filters.availability);
  if (filters.cursor !== null) params.set("cursor", filters.cursor);
  const query = params.toString();
  const response = await apiRequest(query ? `/talent/directory?${query}` : "/talent/directory", { signal, cache: "no-store" });
  return readJson<TalentDirectoryPage>(response);
}
