import { ApiRequestError, apiBasePath, apiError, apiRequest, jsonPost, readJson } from "./apiClient";

export type ProfileAvailability = "open" | "interviewing";
export type ResumeAvailability = "available" | "missing" | "restricted";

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
  availability: ProfileAvailability | null;
  avatarUrl: string | null;
  resumeStatus?: "available" | "missing";
};

export type PublicTalentProfileData = {
  name: string;
  avatarUrl?: string | null;
  resumeStatus?: ResumeAvailability;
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

type TalentProfileUpdate = Omit<TalentProfileData, "education" | "bio" | "avatarUrl" | "resumeStatus"> & {
  education: string;
  bio: string;
};

// Loads the signed-in user's profile.
export async function getTalentProfile(signal: AbortSignal) {
  return readJson<TalentProfileData>(await apiRequest("/talent/profile", { signal, cache: "no-store" }));
}

// Loads another user's public profile.
export async function getPublicTalentProfile(userId: string, signal: AbortSignal) {
  const response = await apiRequest(`/talent/profiles/${encodeURIComponent(userId)}`, { signal, cache: "no-store" });
  return readJson<PublicTalentProfileData>(response);
}

// Saves updated profile details through the API.
export async function saveTalentProfile(profile: TalentProfileUpdate, signal?: AbortSignal) {
  return readJson<TalentProfileData>(await apiRequest("/talent/profile", { ...jsonPost(profile), method: "PUT", signal }));
}

export type ProfileMediaKind = "avatar" | "resume";

// Uploads an avatar or PDF with progress updates and cancellation.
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
    // Cancels the active file upload request.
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
    request.open("POST", `${apiBasePath}/talent/profile/${kind}`);
    request.responseType = "json";
    request.withCredentials = true;
    signal.addEventListener("abort", abort, { once: true });
    request.send(body);
  });
}

// Removes the selected profile file through the API.
export async function deleteTalentProfileMedia(kind: ProfileMediaKind, signal: AbortSignal) {
  await apiRequest(`/talent/profile/${kind}`, { method: "DELETE", signal });
}

// Builds the API path for a user's PDF resume.
function talentResumePath(userId: string) {
  return `/talent/profiles/${encodeURIComponent(userId)}/resume`;
}

// Builds the authenticated resume download URL.
export function talentResumeUrl(userId: string) {
  return apiBasePath + talentResumePath(userId);
}

// Downloads a resume as a Blob for preview.
export async function getTalentResume(userId: string, signal: AbortSignal) {
  const response = await apiRequest(talentResumePath(userId), { cache: "no-store", signal });
  return response.blob();
}

// Checks resume availability using the legacy HEAD request.
export async function hasTalentResume(userId: string, signal: AbortSignal) {
  try {
    await apiRequest(talentResumePath(userId), { method: "HEAD", cache: "no-store", signal });
    return true;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return false;
    throw error;
  }
}
