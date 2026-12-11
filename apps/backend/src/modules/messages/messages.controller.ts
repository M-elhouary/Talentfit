import type { RequestHandler } from "express";
import { isUuid } from "../../shared/uuid.js";
import {
  MessageConversationNotFoundError,
  MessageFriendshipRequiredError,
  MessageParticipantNotFoundError,
  SelfConversationError,
} from "./messages.errors.js";
import {
  parseEmptyMutationBody,
  parseMessagePaginationQuery,
  parseSendMessageBody,
  parseStartConversationBody,
} from "./messages.schemas.js";
import {
  listConversations,
  listMessages,
  markConversationRead,
  sendMessage,
  startConversation,
} from "./messages.service.js";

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
  if (error instanceof MessageConversationNotFoundError) {
    respondError(res, 404, "CONVERSATION_NOT_FOUND", error.message);
  } else if (error instanceof MessageFriendshipRequiredError) {
    respondError(res, 403, "FRIENDSHIP_REQUIRED", error.message);
  } else if (error instanceof MessageParticipantNotFoundError) {
    respondError(res, 404, "USER_NOT_FOUND", error.message);
  } else if (error instanceof SelfConversationError) {
    respondError(res, 409, "CONFLICT", error.message);
  } else {
    return false;
  }
  return true;
}

function getAuthenticatedUserId(req: Parameters<RequestHandler>[0]): string {
  if (!req.user) throw new Error("Message endpoints require an authenticated Talent.");
  return req.user.id;
}

export const listConversationsController: RequestHandler = async (req, res, next) => {
  const parsedQuery = parseMessagePaginationQuery(req.query);
  if (!parsedQuery.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Query parameters are invalid.", parsedQuery.details);
    return;
  }

  try {
    res.json(await listConversations(getAuthenticatedUserId(req), parsedQuery.data));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const startConversationController: RequestHandler = async (req, res, next) => {
  const parsedBody = parseStartConversationBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    const conversation = await startConversation(getAuthenticatedUserId(req), parsedBody.data.participantId);
    const participant = conversation.participantAId === req.user?.id
      ? conversation.participantB
      : conversation.participantA;
    const message = conversation.messages[0];
    res.status(201).json({
      id: conversation.id,
      participant: {
        id: participant.id,
        name: [participant.studentProfile?.firstName, participant.studentProfile?.lastName]
          .filter(Boolean)
          .join(" ") || "Talent",
        role: "Talent",
      },
      preview: message?.body ?? "",
      time: message?.createdAt.toISOString() ?? conversation.updatedAt.toISOString(),
      unread: false,
    });
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

function getConversationId(req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1]): string | undefined {
  const conversationId = req.params.conversationId;
  if (typeof conversationId !== "string" || !isUuid(conversationId)) {
    respondError(res, 422, "VALIDATION_ERROR", "Conversation ID is invalid.", [
      { field: "conversationId", message: "must be a valid UUID" },
    ]);
    return undefined;
  }
  return conversationId;
}

export const listMessagesController: RequestHandler = async (req, res, next) => {
  const conversationId = getConversationId(req, res);
  if (!conversationId) return;
  const parsedQuery = parseMessagePaginationQuery(req.query);
  if (!parsedQuery.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Query parameters are invalid.", parsedQuery.details);
    return;
  }

  try {
    res.json(await listMessages(conversationId, getAuthenticatedUserId(req), parsedQuery.data));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const sendMessageController: RequestHandler = async (req, res, next) => {
  const conversationId = getConversationId(req, res);
  if (!conversationId) return;
  const parsedBody = parseSendMessageBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    res.status(201).json(await sendMessage(
      conversationId,
      getAuthenticatedUserId(req),
      parsedBody.data.body,
    ));
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};

export const markConversationReadController: RequestHandler = async (req, res, next) => {
  const conversationId = getConversationId(req, res);
  if (!conversationId) return;
  const parsedBody = parseEmptyMutationBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    await markConversationRead(conversationId, getAuthenticatedUserId(req));
    res.status(204).end();
  } catch (error) {
    if (!respondServiceError(error, res)) next(error);
  }
};
