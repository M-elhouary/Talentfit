import type { Request, RequestHandler } from "express";
import { getSessionUser } from "../modules/auth/auth.service.js";
import { getSessionToken } from "../modules/auth/session-cookie.js";
import { respondUnauthenticated } from "../shared/http.js";

type AuthenticatedUser = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

async function authenticate(req: Request): Promise<AuthenticatedUser | null> {
  const user = await getSessionUser(getSessionToken(req.get("cookie")));
  req.user = user ?? undefined;
  return user;
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user && !await authenticate(req)) {
      respondUnauthenticated(res);
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};
