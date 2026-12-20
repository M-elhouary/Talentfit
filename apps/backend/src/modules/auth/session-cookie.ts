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

export function setSessionCookie(res: Response, token: string): void {
  res.clearCookie("sid", { ...sessionCookieBaseOptions, path: legacySessionCookiePath });
  res.cookie("sid", token, { ...sessionCookieBaseOptions, maxAge: sessionMaxAgeMs });
}

export function getSessionToken(cookieHeader: string | undefined): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }

  let sessionToken: string | undefined;
  for (const cookie of cookieHeader.split(";")) {
    const separatorIndex = cookie.indexOf("=");
    if (separatorIndex < 0 || cookie.slice(0, separatorIndex).trim() !== "sid") {
      continue;
    }

    if (sessionToken !== undefined) {
      return undefined;
    }

    const value = cookie.slice(separatorIndex + 1).trim();
    if (!/^[A-Za-z0-9_-]{43}$/.test(value)) {
      return undefined;
    }
    sessionToken = value;
  }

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
  if (!cookieHeader) {
    return undefined;
  }

  const values = cookieHeader.split(";")
    .map(cookie => cookie.trim())
    .filter(cookie => cookie.startsWith(`${googleOAuthStateCookieName}=`));
  if (values.length !== 1) {
    return undefined;
  }

  const state = values[0]?.slice(googleOAuthStateCookieName.length + 1);
  return state && /^[A-Za-z0-9_-]{43}$/.test(state) ? state : undefined;
}

export function clearGoogleOAuthStateCookie(res: Response): void {
  res.clearCookie(googleOAuthStateCookieName, {
    ...sessionCookieBaseOptions,
    path: googleOAuthStateCookiePath,
  });
}
