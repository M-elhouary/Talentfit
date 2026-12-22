import type { Request, RequestHandler } from "express";

export type HttpErrorDetails = { field: string; message: string }[];

export function respondUnauthenticated(res: Parameters<RequestHandler>[1]): void {
  respondError(res, 401, "UNAUTHENTICATED", "A valid session is required.");
}

export function respondError(
  res: Parameters<RequestHandler>[1],
  status: number,
  code: string,
  message: string,
  details?: HttpErrorDetails,
): void {
  res.status(status).json({
    error: {
      code,
      message,
      requestId: res.locals.requestId,
      ...(details ? { details } : {}),
    },
  });
}

export function getAuthenticatedUserId(
  req: Request,
  endpointName: string,
): string {
  if (!req.user) throw new Error(`${endpointName} requires an authenticated user.`);
  return req.user.id;
}
