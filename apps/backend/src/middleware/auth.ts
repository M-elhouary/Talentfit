import type { UserRole } from "@prisma/client";
import type { Request, RequestHandler } from "express";
import { getSessionUser } from "../modules/auth/auth.service.js";
import { getSessionToken } from "../modules/auth/session-cookie.js";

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

function respondUnauthenticated(res: Parameters<RequestHandler>[1]): void {
  res.status(401).json({
    error: {
      code: "UNAUTHENTICATED",
      message: "A valid session is required.",
      requestId: res.locals.requestId,
    },
  });
}

function respondForbidden(res: Parameters<RequestHandler>[1]): void {
  res.status(403).json({
    error: {
      code: "FORBIDDEN",
      message: "You are not authorized to access this resource.",
      requestId: res.locals.requestId,
    },
  });
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    if (!await authenticate(req)) {
      respondUnauthenticated(res);
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
};

export function requireRole(role: UserRole): RequestHandler {
  return async (req, res, next) => {
    try {
      const user = req.user ?? await authenticate(req);
      if (!user) {
        respondUnauthenticated(res);
        return;
      }

      if (user.role !== role) {
        respondForbidden(res);
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export const optionalAuth: RequestHandler = async (req, _res, next) => {
  try {
    await authenticate(req);
    next();
  } catch (error) {
    next(error);
  }
};
