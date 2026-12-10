import type { RequestHandler } from "express";
import {
  acceptFriendRequest,
  cancelOrDeclineFriendRequest,
  FriendRequestConflictError,
  FriendRequestNotFoundError,
  FriendRequestTargetNotFoundError,
  FriendshipNotFoundError,
  listFriends,
  listIncomingRequests,
  listOutgoingRequests,
  removeFriend,
  SelfFriendRequestError,
  sendFriendRequest,
} from "./friends.service.js";
import {
  isUuid,
  parseFriendMutationBody,
  parseSendFriendRequestBody,
} from "./friends.schemas.js";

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
    respondError(res, 409, "CONFLICT", error.message);
  } else if (error instanceof FriendRequestConflictError) {
    respondError(res, 409, "CONFLICT", error.message);
  } else if (error instanceof FriendRequestNotFoundError) {
    respondError(res, 404, "FRIEND_REQUEST_NOT_FOUND", error.message);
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
    res.json(await listFriends(getAuthenticatedUserId(req)));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const getIncomingFriendRequestsController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await listIncomingRequests(getAuthenticatedUserId(req)));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const getOutgoingFriendRequestsController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await listOutgoingRequests(getAuthenticatedUserId(req)));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

function validateEmptyMutationBody(req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1]): boolean {
  const parsedBody = parseFriendMutationBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return false;
  }
  return true;
}

export const sendFriendRequestController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseSendFriendRequestBody(req.body);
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
    respondError(res, 422, "VALIDATION_ERROR", "Request ID is invalid.", [
      { field: "requestId", message: "must be a valid UUID" },
    ]);
    return;
  }
  if (!validateEmptyMutationBody(req, res)) {
    return;
  }

  try {
    await acceptFriendRequest(getAuthenticatedUserId(req), requestId);
    res.status(204).end();
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const cancelOrDeclineFriendRequestController: RequestHandler = async (req, res, next) => {
  const requestId = req.params.requestId;
  if (typeof requestId !== "string" || !isUuid(requestId)) {
    respondError(res, 422, "VALIDATION_ERROR", "Request ID is invalid.", [
      { field: "requestId", message: "must be a valid UUID" },
    ]);
    return;
  }
  if (!validateEmptyMutationBody(req, res)) return;

  try {
    await cancelOrDeclineFriendRequest(getAuthenticatedUserId(req), requestId);
    res.status(204).end();
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const removeFriendshipController: RequestHandler = async (req, res, next) => {
  const friendId = req.params.friendId;
  if (typeof friendId !== "string" || !isUuid(friendId)) {
    respondError(res, 422, "VALIDATION_ERROR", "User ID is invalid.", [
      { field: "friendId", message: "must be a valid UUID" },
    ]);
    return;
  }
  if (!validateEmptyMutationBody(req, res)) {
    return;
  }

  try {
    await removeFriend(getAuthenticatedUserId(req), friendId);
    res.status(204).end();
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};
