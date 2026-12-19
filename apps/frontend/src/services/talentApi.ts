import { ApiRequestError, apiRequest, readJson } from "./apiClient";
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
  if (Array.isArray(data.roles) && Array.isArray(data.understoodTopics)) return data;

  // Older deployments expose the review catalog through the interview endpoint.
  try {
    return { ...data, ...await getInterviewTopics(signal) };
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return { ...data, roles: [], understoodTopics: [] };
    }
    throw error;
  }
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
