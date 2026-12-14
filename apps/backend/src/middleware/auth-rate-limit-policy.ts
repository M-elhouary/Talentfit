import { rateLimit } from "express-rate-limit";
import type { Store } from "express-rate-limit";

const windowMs = 15 * 60 * 1000;

export function createAuthRateLimit(store?: Store) {
  return rateLimit({
    windowMs,
    limit: 10000,
    standardHeaders: true,
    legacyHeaders: false,
    ...(store ? { store } : {}),
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many authentication requests. Please try again later.",
          requestId: res.locals.requestId,
        },
      });
    },
  });
}
