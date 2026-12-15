import { apiRequest, readJson } from "./apiClient";
import type { ProfileAvailability } from "./profileApi";

export type TalentDashboardData = {
  firstName: string | null;
  profile: { completion: number; missingFields: string[] };
  preparation: { completedSessions: number; averageScore: number | null; overallProgress: number };
  topics: {
    id: string;
    name: string;
    description: string;
    progress: number;
    status: "completed" | "in-progress" | "available";
  }[];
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
  return readJson<TalentDashboardData>(response);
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
