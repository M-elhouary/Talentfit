import type { CookieOptions, Response } from "express";

const sessionMaxAgeMs = 7 * 24 * 60 * 60 * 1000;
const legacySessionCookiePath = "/api/v1";
const googleOAuthStateCookieName = "google_oauth_state";
const googleOAuthStateCookiePath = "/api/v1/auth/google/callback";
const googleOAuthStateCookieMaxAgeMs = 10 * 60 * 1000;

const sessionCookieBaseOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

function getCookieValues(cookieHeader: string | undefined, name: string): string[] {
  if (!cookieHeader) return [];

  return cookieHeader.split(";").flatMap((cookie) => {
    const separatorIndex = cookie.indexOf("=");
    if (separatorIndex < 0 || cookie.slice(0, separatorIndex).trim() !== name) return [];
    return [cookie.slice(separatorIndex + 1).trim()];
  });
}

export function setSessionCookie(res: Response, token: string): void {
  res.clearCookie("sid", { ...sessionCookieBaseOptions, path: legacySessionCookiePath });
  res.cookie("sid", token, { ...sessionCookieBaseOptions, maxAge: sessionMaxAgeMs });
}

export function getSessionToken(cookieHeader: string | undefined): string | undefined {
  const values = getCookieValues(cookieHeader, "sid");
  const [sessionToken] = values;
  if (values.length !== 1 || !sessionToken || !/^[A-Za-z0-9_-]{43}$/.test(sessionToken)) return undefined;
  return sessionToken;
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie("sid", sessionCookieBaseOptions);
  res.clearCookie("sid", { ...sessionCookieBaseOptions, path: legacySessionCookiePath });
}

export function setGoogleOAuthStateCookie(res: Response, state: string): void {
  res.cookie(googleOAuthStateCookieName, state, {
    ...sessionCookieBaseOptions,
    path: googleOAuthStateCookiePath,
    maxAge: googleOAuthStateCookieMaxAgeMs,
  });
}

export function getGoogleOAuthStateCookie(cookieHeader: string | undefined): string | undefined {
  const values = getCookieValues(cookieHeader, googleOAuthStateCookieName);
  if (values.length !== 1) {
    return undefined;
  }

  const [state] = values;
  return state && /^[A-Za-z0-9_-]{43}$/.test(state) ? state : undefined;
}

export function clearGoogleOAuthStateCookie(res: Response): void {
  res.clearCookie(googleOAuthStateCookieName, {
    ...sessionCookieBaseOptions,
    path: googleOAuthStateCookiePath,
  });
}
