export const talentFrame = "w-full px-4 sm:px-6 lg:px-[clamp(2rem,3vw,4rem)]";

export const talentRoutes = {
  dashboard: "/talent/dashboard",
  interview: "/talent/interview",
  profile: "/talent/profile",
} as const;

export function talentPath(pathname: string) {
  return pathname.replace(/\/+$/, "");
}

export function isTalentPage(pathname: string) {
  return Object.values(talentRoutes).some((path) => path === talentPath(pathname));
}
