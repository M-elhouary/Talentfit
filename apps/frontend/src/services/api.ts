export type AuthUser = {
  id: string;
  email: string;
  role: "TALENT" | "ADMIN";
};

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

export type TalentProfileData = {
  firstName: string;
  lastName: string;
  careerPath: string | null;
  skills: string[];
  education: string | null;
  bio: string | null;
  title: string | null;
  location: string | null;
  experience: string | null;
  github: string | null;
  linkedin: string | null;
  portfolio: string | null;
  availability: DirectoryAvailability | null;
  avatarUrl: string | null;
};

export type PublicTalentProfileData = {
  name: string;
  avatarUrl?: string | null;
  title: string | null;
  availability: string | null;
  location: string | null;
  about: string | null;
  skills: string[];
  experience: string | null;
  education: string | null;
  github: string | null;
  linkedin: string | null;
};

type DirectoryAvailability = "open" | "interviewing";
export type TalentDirectorySort = "newest" | "oldest" | "name_asc" | "name_desc";

export type TalentDirectoryPage = {
  profiles: {
    userId: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null;
    professionalTitle: string;
    availability?: DirectoryAvailability;
    location: string;
    skills: string[];
  }[];
  nextCursor: string | null;
  totalCount?: number;
};

type FriendProfile = {
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  professionalTitle?: string | null;
};

export type TalentFriend = {
  id: string;
  userId: string;
  profile?: FriendProfile | null;
};

export type TalentFriendRequest = {
  id: string;
  requesterId: string;
  recipientId: string;
  createdAt: string;
  profile?: FriendProfile | null;
};

type TalentProfileUpdate = Omit<TalentProfileData, "education" | "bio" | "avatarUrl"> & {
  education: string;
  bio: string;
};

export type PracticeQuestions = { name: string; questions: { prompt: string; choices: string[] }[] };
export type PracticeResult = { score: number; review: { correct: boolean; answer: number; explanation: string }[] };

type SignInDetails = { email: string; password: string };
type SignUpDetails = SignInDetails & { firstName: string; lastName: string };

type ValidationIssue = { field: string; message: string };

type ErrorBody = {
  error?: {
    message?: string;
    details?: ValidationIssue[];
  };
};

export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number, readonly details: ValidationIssue[] = []) {
    super(message);
  }
}

function apiError(body: ErrorBody | null, status: number) {
  const issues = body?.error?.details?.map(({ field, message }) => {
    let label = field;
    if (field === "firstName") label = "First name";
    if (field === "lastName") label = "Last name";
    if (field === "newEmail") label = "New email address";
    if (field === "currentPassword") label = "Current password";
    return `${label} ${message}.`;
  });
  const message = issues?.length ? issues.join(" ") : body?.error?.message;
  return new ApiRequestError(message || "The request failed. Try again in a moment.", status, body?.error?.details);
}

async function apiRequest(path: string, options: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch("/api/v1" + path, {
      ...options,
      credentials: "include",
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error("Could not reach TalentFit. Try again in a moment.");
  }

  if (!response.ok) {
    const body: ErrorBody | null = await response.json().catch(() => null);
    throw apiError(body, response.status);
  }

  return response;
}

function authRequest(path: string, options: RequestInit = {}) {
  return apiRequest("/auth" + path, options);
}

async function readJson<T>(response: Response): Promise<T> {
  try {
    return await response.json();
  } catch {
    throw new Error("TalentFit returned an unexpected response. Try again in a moment.");
  }
}

function jsonPost(details: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
  };
}

export async function signUp(details: SignUpDetails) {
  const response = await authRequest("/register/talent", jsonPost(details));
  return readJson<{ user: AuthUser; emailVerificationRequired: true }>(response);
}

export async function signIn(details: SignInDetails) {
  const response = await authRequest("/login", jsonPost(details));
  const { user } = await readJson<{ user: AuthUser }>(response);
  return user;
}

export async function verifyEmail(token: string) {
  const response = await authRequest("/verify-email", jsonPost({ token }));
  return readJson<{ message: string }>(response);
}

export async function requestEmailChange(newEmail: string, currentPassword: string) {
  await authRequest("/email/change", jsonPost({ newEmail, currentPassword }));
}

export async function confirmEmailChange(token: string) {
  await authRequest("/email/change/verify", jsonPost({ token }));
}

export async function requestPasswordReset(email: string) {
  await authRequest("/forgot-password", jsonPost({ email }));
}

export async function resetPassword(token: string, newPassword: string): Promise<"updated" | "invalid"> {
  try {
    await authRequest("/reset-password", jsonPost({ token, newPassword }));
    return "updated";
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 400) return "invalid";
    throw error;
  }
}

export async function getSession(signal: AbortSignal) {
  try {
    const response = await authRequest("/session", { cache: "no-store", signal });
    const { user } = await readJson<{ user: AuthUser }>(response);
    return user;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) return null;
    throw error;
  }
}

export async function getTalentDashboard(signal: AbortSignal) {
  const response = await apiRequest("/talent/dashboard", { signal, cache: "no-store" });
  return readJson<TalentDashboardData>(response);
}

export async function searchTalentDirectory(
  filters: { query: string; availability: DirectoryAvailability | ""; sort: TalentDirectorySort | null; cursor: string | null },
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

export async function getTalentFriends(signal: AbortSignal) {
  const response = await apiRequest("/talent/friends", { signal, cache: "no-store" });
  const { friends } = await readJson<{ friends: TalentFriend[] }>(response);
  return friends;
}

export async function getTalentFriendRequests(direction: "incoming" | "outgoing", signal: AbortSignal) {
  const response = await apiRequest(`/talent/friends/requests/${direction}`, { signal, cache: "no-store" });
  const { requests } = await readJson<{ requests: TalentFriendRequest[] }>(response);
  return requests;
}

export async function sendTalentFriendRequest(recipientId: string) {
  const response = await apiRequest("/talent/friends/requests", jsonPost({ recipientId }));
  return readJson<{ id: string }>(response);
}

export async function acceptTalentFriendRequest(id: string) {
  await apiRequest(`/talent/friends/requests/${encodeURIComponent(id)}/accept`, { method: "PATCH" });
}

export async function dismissTalentFriendRequest(id: string) {
  await apiRequest(`/talent/friends/requests/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function removeTalentFriend(userId: string) {
  await apiRequest(`/talent/friends/${encodeURIComponent(userId)}`, { method: "DELETE" });
}

export type Conversation = {
  id: string;
  participant: { id: string; name: string; role: string; avatar?: string };
  preview: string;
  time: string;
  unread: boolean;
};

export type ChatMessage = { id: string; text: string; time: string; sent: boolean };

const conversationsPath = "/talent/conversations";

export const talentMessaging = {
  async list(signal: AbortSignal, cursor?: string) {
    const query = cursor ? `?${new URLSearchParams({ cursor })}` : "";
    const response = await apiRequest(conversationsPath + query, { signal, cache: "no-store" });
    return readJson<{ conversations: Conversation[]; nextCursor: string | null }>(response);
  },
  async history(id: string, signal: AbortSignal, cursor?: string) {
    const query = cursor ? `?${new URLSearchParams({ cursor })}` : "";
    const response = await apiRequest(`${conversationsPath}/${encodeURIComponent(id)}/messages${query}`, { signal, cache: "no-store" });
    return readJson<{ messages: ChatMessage[]; nextCursor: string | null; peerReadAt: string | null }>(response);
  },
  async start(participantId: string) {
    return readJson<Conversation>(await apiRequest(conversationsPath, jsonPost({ participantId })));
  },
  async send(id: string, text: string) {
    const response = await apiRequest(`${conversationsPath}/${encodeURIComponent(id)}/messages`, jsonPost({ body: text }));
    return readJson<ChatMessage>(response);
  },
  async markRead(id: string) {
    await apiRequest(`${conversationsPath}/${encodeURIComponent(id)}/read`, { method: "PATCH" });
  },
};

export async function getTalentProfile(signal: AbortSignal) {
  return readJson<TalentProfileData>(await apiRequest("/talent/profile", { signal, cache: "no-store" }));
}

export async function getPublicTalentProfile(userId: string, signal: AbortSignal) {
  const response = await apiRequest(`/talent/profiles/${encodeURIComponent(userId)}`, { signal, cache: "no-store" });
  return readJson<PublicTalentProfileData>(response);
}

export async function saveTalentProfile(profile: TalentProfileUpdate, signal?: AbortSignal) {
  return readJson<TalentProfileData>(await apiRequest("/talent/profile", { ...jsonPost(profile), method: "PUT", signal }));
}

export type ProfileMediaKind = "avatar" | "resume";

export function uploadTalentProfileMedia(kind: ProfileMediaKind, file: File, { signal, onProgress }: {
  signal: AbortSignal;
  onProgress: (progress: number | null | "confirming") => void;
}): Promise<string | null> {
  const body = new FormData();
  body.append("file", file);

  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }

    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    request.upload.onprogress = ({ lengthComputable, loaded, total }) => {
      onProgress(lengthComputable && total > 0 ? Math.floor(100 * loaded / total) : null);
    };
    request.upload.onload = () => onProgress("confirming");
    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        reject(apiError(request.response, request.status));
      } else if (kind === "resume") {
        resolve(null);
      } else if (typeof request.response?.avatarUrl === "string") {
        resolve(request.response.avatarUrl);
      } else {
        reject(new Error("TalentFit returned an unexpected response. Try again in a moment."));
      }
    };
    request.onerror = () => reject(new Error("Could not reach TalentFit. Try again in a moment."));
    request.onabort = () => reject(signal.reason);
    request.onloadend = () => signal.removeEventListener("abort", abort);
    request.open("POST", `/api/v1/talent/profile/${kind}`);
    request.responseType = "json";
    request.withCredentials = true;
    signal.addEventListener("abort", abort, { once: true });
    request.send(body);
  });
}

export async function deleteTalentProfileMedia(kind: ProfileMediaKind, signal: AbortSignal) {
  await apiRequest(`/talent/profile/${kind}`, { method: "DELETE", signal });
}

function talentResumePath(userId: string) {
  return `/talent/profiles/${encodeURIComponent(userId)}/resume`;
}

export function talentAvatarUrl(userId: string) {
  return `/api/v1/talent/profiles/${encodeURIComponent(userId)}/avatar`;
}

export function talentResumeUrl(userId: string) {
  return "/api/v1" + talentResumePath(userId);
}

export async function getTalentResume(userId: string, signal: AbortSignal) {
  const response = await apiRequest(talentResumePath(userId), { cache: "no-store", signal });
  return response.blob();
}

export async function hasTalentResume(userId: string, signal: AbortSignal) {
  try {
    await apiRequest(talentResumePath(userId), { method: "HEAD", cache: "no-store", signal });
    return true;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return false;
    throw error;
  }
}

export async function getPracticeQuestions(topicId: string, signal: AbortSignal) {
  return readJson<PracticeQuestions>(await apiRequest(`/talent/practice/${encodeURIComponent(topicId)}`, { signal, cache: "no-store" }));
}

export async function submitPractice(topicId: string, attemptId: string, answers: number[]) {
  return readJson<PracticeResult>(await apiRequest(`/talent/practice/${encodeURIComponent(topicId)}`, jsonPost({ attemptId, answers })));
}

export async function signOut() {
  await authRequest("/logout", { method: "POST" });
}

export async function deactivateAccount() {
  await authRequest("/account/deactivate", { method: "PATCH" });
}

export async function deleteAccount() {
  await authRequest("/account", { method: "DELETE" });
}

export function authErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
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
