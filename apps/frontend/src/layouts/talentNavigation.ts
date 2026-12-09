export const talentFrame = "w-full px-4 sm:px-6 lg:px-[clamp(2rem,3vw,4rem)]";

export const talentRoutes = {
  dashboard: "/talent/dashboard",
  directory: "/talent/directory",
  interview: "/talent/interview",
  messages: "/talent/messages",
  profile: "/talent/profile",
  settings: "/talent/settings",
  publicProfile: (id: string) => `/talent/${encodeURIComponent(id)}`,
  training: (id: string, role?: string) => `/training/${encodeURIComponent(id)}${role ? `?role=${encodeURIComponent(role)}` : ""}`,
} as const;

export function talentPath(pathname: string) {
  return pathname.replace(/\/+$/, "");
}

export function isTalentPage(pathname: string) {
  const path = talentPath(pathname);
  return path === talentRoutes.dashboard || path === talentRoutes.directory || path === talentRoutes.interview ||
    path === talentRoutes.messages || path === talentRoutes.profile || path === talentRoutes.settings ||
    Boolean(publicTalentId(path) || trainingTopicId(path));
}

function routeId(pathname: string, prefix: string) {
  if (!pathname.startsWith(prefix)) return null;
  const value = pathname.slice(prefix.length);
  if (!value || value.includes("/")) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function publicTalentId(pathname: string) {
  const id = routeId(pathname, "/talent/");
  return id && !["dashboard", "directory", "interview", "profile", "settings", "messages"].includes(id) ? id : null;
}

export function trainingTopicId(pathname: string) {
  return routeId(pathname, "/training/");
}
