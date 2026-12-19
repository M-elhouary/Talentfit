import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { prisma } from "../../database/client.js";
import {
  getInterviewTopicLookupIds,
  getInterviewRolesWithStats,
  interviewRoles,
  interviewTopicIds,
  normalizeInterviewRoleId,
  normalizeInterviewTopicId,
} from "./interview-topics.js";
import { parseTopicStatusBody, parseTrainingMessageBody } from "./preparation.schemas.js";

type TrainingMessage = {
  id: string;
  author: "talent" | "mentor";
  text: string;
  time: string;
  grounded?: boolean;
  sources?: { title: string; section: string | null }[];
};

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

function getAuthenticatedUserId(req: Parameters<RequestHandler>[0]): string {
  if (!req.user) throw new Error("Interview preparation requires an authenticated Talent.");
  return req.user.id;
}

function resolveRole(topicId: string, requestedRole: unknown) {
  if (typeof requestedRole === "string") {
    const roleId = normalizeInterviewRoleId(requestedRole);
    const role = interviewRoles.find(({ id }) => id === roleId);
    if (role?.topics.some(({ id }) => id === topicId)) return role;
  }
  return interviewRoles.find(({ topics }) => topics.some(({ id }) => id === topicId));
}

function findTopic(roleId: string, topicId: string) {
  const role = interviewRoles.find(({ id }) => id === roleId);
  return role?.topics.find(({ id }) => id === topicId);
}

async function getTopicUnderstood(userId: string, topicId: string): Promise<boolean> {
  const reviews = await prisma.interviewTopicReview.findMany({
    where: { userId, topicId: { in: getInterviewTopicLookupIds(topicId) } },
    select: { topicId: true, understood: true },
    orderBy: { updatedAt: "desc" },
  });
  const review = reviews.find(({ topicId: reviewedId }) => reviewedId === topicId) ?? reviews[0];
  return review?.understood ?? false;
}

export const getInterviewTopicsController: RequestHandler = async (req, res, next) => {
  try {
    const reviews = await prisma.interviewTopicReview.findMany({
      where: { userId: getAuthenticatedUserId(req) },
      select: { topicId: true, understood: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    });
    const progressByTopic = new Map<string, { topicId: string; understood: boolean }>();
    for (const review of reviews) {
      const topicId = normalizeInterviewTopicId(review.topicId);
      if (!interviewTopicIds.has(topicId)) continue;
      const current = progressByTopic.get(topicId);
      if (!current || (review.topicId === topicId && current.topicId !== topicId)) {
        progressByTopic.set(topicId, { topicId: review.topicId, understood: review.understood });
      }
    }
    const understoodTopics = [...progressByTopic]
      .filter(([, review]) => review.understood)
      .map(([topicId]) => topicId);
    res.json({
      roles: getInterviewRolesWithStats(new Set(understoodTopics)),
      understoodTopics,
    });
  } catch (error) {
    next(error);
  }
};

export const setInterviewTopicStatusController: RequestHandler = async (req, res, next) => {
  const requestedTopicId = req.params.topicId;
  if (typeof requestedTopicId !== "string") {
    respondError(res, 404, "TOPIC_NOT_FOUND", "This interview topic is unavailable.");
    return;
  }
  const topicId = normalizeInterviewTopicId(requestedTopicId);
  if (!interviewTopicIds.has(topicId)) {
    respondError(res, 404, "TOPIC_NOT_FOUND", "This interview topic is unavailable.");
    return;
  }

  const parsedBody = parseTopicStatusBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  try {
    const userId = getAuthenticatedUserId(req);
    await prisma.interviewTopicReview.upsert({
      where: {
        userId_topicId: { userId, topicId },
      },
      create: {
        userId,
        topicId,
        understood: parsedBody.understood,
      },
      update: { understood: parsedBody.understood },
    });
    res.json({ understood: parsedBody.understood });
  } catch (error) {
    next(error);
  }
};

export const getTopicTrainingController: RequestHandler = async (req, res, next) => {
  const requestedTopicId = req.params.topicId;
  if (typeof requestedTopicId !== "string") {
    respondError(res, 404, "TOPIC_NOT_FOUND", "This interview topic is unavailable.");
    return;
  }
  const topicId = normalizeInterviewTopicId(requestedTopicId);
  if (!interviewTopicIds.has(topicId)) {
    respondError(res, 404, "TOPIC_NOT_FOUND", "This interview topic is unavailable.");
    return;
  }

  const role = resolveRole(topicId, req.query.role);
  if (!role) {
    respondError(res, 404, "TOPIC_NOT_FOUND", "This interview topic is unavailable.");
    return;
  }
  const topic = findTopic(role.id, topicId);
  if (!topic) {
    respondError(res, 404, "TOPIC_NOT_FOUND", "This interview topic is unavailable.");
    return;
  }

  try {
    res.json({
      topic,
      roleId: role.id,
      roleName: role.name,
      understood: await getTopicUnderstood(getAuthenticatedUserId(req), topicId),
      messages: [],
    });
  } catch (error) {
    next(error);
  }
};

export const sendTopicTrainingMessageController: RequestHandler = async (req, res) => {
  const requestedTopicId = req.params.topicId;
  if (typeof requestedTopicId !== "string") {
    respondError(res, 404, "TOPIC_NOT_FOUND", "This interview topic is unavailable.");
    return;
  }
  const topicId = normalizeInterviewTopicId(requestedTopicId);
  if (!interviewTopicIds.has(topicId)) {
    respondError(res, 404, "TOPIC_NOT_FOUND", "This interview topic is unavailable.");
    return;
  }

  const parsedBody = parseTrainingMessageBody(req.body);
  if (!parsedBody.success) {
    respondError(res, 422, "VALIDATION_ERROR", "Request body is invalid.", parsedBody.details);
    return;
  }

  const roleId = normalizeInterviewRoleId(parsedBody.data.role);
  const role = interviewRoles.find(({ id }) => id === roleId);
  if (!role || !role.topics.some(({ id }) => id === topicId)) {
    respondError(res, 422, "VALIDATION_ERROR", "The selected role does not contain this topic.", [
      { field: "role", message: "is not valid for this topic" },
    ]);
    return;
  }

  const gatewayUrl = process.env.AI_GATEWAY_URL?.trim() || "http://ai-gateway:8003";
  const internalToken = process.env.INTERNAL_TOKEN?.trim() || "replace-with-strong-secret";
  if (!gatewayUrl || !internalToken) {
    respondError(res, 503, "AI_SERVICE_UNAVAILABLE", "The AI training service is not configured.");
    return;
  }

  const userId = getAuthenticatedUserId(req);
  const requestId = typeof res.locals.requestId === "string" ? res.locals.requestId : randomUUID();
  let upstream: Response;
  try {
    upstream = await fetch(`${gatewayUrl.replace(/\/$/, "")}/v1/ask`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-Token": internalToken,
        "X-User-Id": userId,
        "X-Request-Id": requestId,
      },
      body: JSON.stringify({
        role: role.id,
        topic: topicId,
        question: parsedBody.data.question,
      }),
      signal: AbortSignal.timeout(125_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      respondError(res, 504, "AI_SERVICE_TIMEOUT", "The AI service did not respond in time.");
    } else {
      respondError(res, 503, "AI_SERVICE_UNAVAILABLE", "The AI training service is temporarily unavailable.");
    }
    return;
  }

  const payload = await upstream.json().catch(() => null) as
    | { answer?: unknown; sources?: unknown; grounded?: unknown; message?: unknown; error?: unknown }
    | null;
  if (!upstream.ok) {
    const upstreamMessage = typeof payload?.message === "string" ? payload.message : "The AI training service returned an error.";
    if (upstream.status === 429) {
      const retryAfter = upstream.headers.get("retry-after");
      res.set("Retry-After", retryAfter ?? "60");
      respondError(res, 429, "RATE_LIMITED", upstreamMessage);
    } else if (upstream.status === 504) {
      respondError(res, 504, "AI_SERVICE_TIMEOUT", upstreamMessage);
    } else if (upstream.status === 503) {
      respondError(res, 503, "AI_SERVICE_UNAVAILABLE", upstreamMessage);
    } else if (upstream.status === 502) {
      respondError(res, 502, "AI_BAD_RESPONSE", upstreamMessage);
    } else if (upstream.status === 422) {
      respondError(res, 422, "VALIDATION_ERROR", upstreamMessage);
    } else {
      respondError(res, 502, "AI_BAD_RESPONSE", upstreamMessage);
    }
    return;
  }

  if (
    typeof payload?.answer !== "string"
    || typeof payload.grounded !== "boolean"
    || !Array.isArray(payload.sources)
  ) {
    respondError(res, 502, "AI_BAD_RESPONSE", "The AI training service returned an invalid response.");
    return;
  }

  const sources = payload.sources.filter((source): source is { title: string; section: string | null } =>
    typeof source === "object"
    && source !== null
    && "title" in source
    && typeof source.title === "string"
    && ("section" in source ? source.section === null || typeof source.section === "string" : true),
  ).map((source) => ({
    title: source.title,
    section: "section" in source ? source.section : null,
  }));

  const now = new Date().toISOString();
  const messages: TrainingMessage[] = [
    { id: parsedBody.data.id, author: "talent", text: parsedBody.data.question, time: now },
    { id: randomUUID(), author: "mentor", text: payload.answer, time: now, grounded: payload.grounded, sources },
  ];
  res.json({ messages });
};
