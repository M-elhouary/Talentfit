import type { RequestHandler } from "express";
import {
  acceptFriendRequest,
  CannotAcceptOwnFriendRequestError,
  FriendConnectionAlreadyExistsError,
  FriendRequestNotFoundError,
  FriendRequestNotPendingError,
  FriendRequestTargetNotFoundError,
  FriendshipNotFoundError,
  getFriends,
  getIncomingFriendRequests,
  getOutgoingFriendRequests,
  removeFriendship,
  SelfFriendRequestError,
  sendFriendRequest,
} from "./friendships.service.js";
import { isUuid, parseFriendRequestBody } from "./friendships.schemas.js";

function respondError(
  res: Parameters<RequestHandler>[1],
  status: number,
  code: string,
  message: string,
  details?: { field: string; message: string }[],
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

function respondServiceError(error: unknown, res: Parameters<RequestHandler>[1]): boolean {
  if (error instanceof FriendRequestTargetNotFoundError) {
    respondError(res, 404, "USER_NOT_FOUND", error.message);
  } else if (error instanceof SelfFriendRequestError) {
    respondError(res, 422, "SELF_FRIEND_REQUEST", error.message);
  } else if (error instanceof FriendConnectionAlreadyExistsError) {
    respondError(res, 409, "FRIEND_CONNECTION_EXISTS", error.message);
  } else if (error instanceof FriendRequestNotFoundError) {
    respondError(res, 404, "FRIEND_REQUEST_NOT_FOUND", error.message);
  } else if (error instanceof CannotAcceptOwnFriendRequestError) {
    respondError(res, 403, "CANNOT_ACCEPT_OWN_REQUEST", error.message);
  } else if (error instanceof FriendRequestNotPendingError) {
    respondError(res, 409, "FRIEND_REQUEST_NOT_PENDING", error.message);
  } else if (error instanceof FriendshipNotFoundError) {
    respondError(res, 404, "FRIENDSHIP_NOT_FOUND", error.message);
  } else {
    return false;
  }
  return true;
}

function getAuthenticatedUserId(req: Parameters<RequestHandler>[0]): string {
  if (!req.user) throw new Error("Friend endpoints require an authenticated Talent.");
  return req.user.id;
}

export const getFriendsController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await getFriends(getAuthenticatedUserId(req)));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const getIncomingFriendRequestsController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await getIncomingFriendRequests(getAuthenticatedUserId(req)));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const getOutgoingFriendRequestsController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await getOutgoingFriendRequests(getAuthenticatedUserId(req)));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const sendFriendRequestController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseFriendRequestBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    const request = await sendFriendRequest(getAuthenticatedUserId(req), parsedBody.data.recipientId);
    res.status(201).json(request);
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const acceptFriendRequestController: RequestHandler = async (req, res, next) => {
  const requestId = req.params.requestId;
  if (typeof requestId !== "string" || !isUuid(requestId)) {
    respondError(res, 400, "BAD_REQUEST", "Request ID must be a valid UUID.");
    return;
  }

  try {
    await acceptFriendRequest(requestId, getAuthenticatedUserId(req));
    res.status(204).end();
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const removeFriendshipController: RequestHandler = async (req, res, next) => {
  const friendUserId = req.params.friendUserId;
  if (typeof friendUserId !== "string" || !isUuid(friendUserId)) {
    respondError(res, 400, "BAD_REQUEST", "User ID must be a valid UUID.");
    return;
  }

  try {
    await removeFriendship(getAuthenticatedUserId(req), friendUserId);
    res.status(204).end();
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};
