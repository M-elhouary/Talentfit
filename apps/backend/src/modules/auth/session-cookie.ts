import type { CookieOptions, Response } from "express";

const sessionMaxAgeMs = 7 * 24 * 60 * 60 * 1000;

const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/api/v1",
  maxAge: sessionMaxAgeMs,
};

export function setSessionCookie(res: Response, token: string): void {
  res.cookie("sid", token, sessionCookieOptions);
}
