export const talentFrame = "w-full px-4 sm:px-6 lg:px-[clamp(2rem,3vw,4rem)]";

export const talentRoutes = {
  dashboard: "/talent/dashboard",
  directory: "/talent/directory",
  interview: "/talent/interview",
  messages: "/talent/messages",
  profile: "/talent/profile",
  settings: "/talent/settings",
  // Builds the URL for a user's public profile.
  publicProfile: (id: string) => `/talent/${encodeURIComponent(id)}`,
  // Builds a training URL with an optional learning role.
  training: (id: string, role?: string) => `/training/${encodeURIComponent(id)}${role ? `?role=${encodeURIComponent(role)}` : ""}`,
} as const;

// Removes trailing slashes from a route path.
export function talentPath(pathname: string) {
  return pathname.replace(/\/+$/, "");
}

// Checks whether a URL belongs to the signed-in area.
export function isTalentPage(pathname: string) {
  const path = talentPath(pathname);
  return path === talentRoutes.dashboard || path === talentRoutes.directory || path === talentRoutes.interview ||
    path === talentRoutes.messages || path === talentRoutes.profile || path === talentRoutes.settings ||
    Boolean(publicTalentId(path) || trainingTopicId(path));
}

// Extracts and decodes an identifier from a route.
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

// Reads a valid user UUID from a public profile URL.
export function publicTalentId(pathname: string) {
  const id = routeId(pathname, "/talent/");
  return id && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id) ? id : null;
}

// Reads the topic identifier from a training URL.
export function trainingTopicId(pathname: string) {
  return routeId(pathname, "/training/");
}
