import type { ChatMessage } from "./messagesApi";

export type ChatEvent =
  | { type: "message"; conversationId: string; message: ChatMessage }
  | { type: "read"; conversationId: string; lastReadAt: string };

type SocketUpdate = ChatEvent
  | { type: "presence.snapshot"; onlineUserIds: string[] }
  | { type: "presence.changed"; userId: string; status: "online" | "offline" };

// Checks whether a value is a non-null object.
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Validates a WebSocket message and converts it into a chat update.
export function parseSocketUpdate(data: string, currentUserId: string): SocketUpdate | null {
  let payload: unknown;
  try {
    payload = JSON.parse(data);
  } catch {
    return null;
  }

  if (!isObject(payload)) return null;

  if (payload.type === "presence.snapshot" && Array.isArray(payload.onlineUserIds)) {
    const onlineUserIds = payload.onlineUserIds.filter((id): id is string => typeof id === "string");
    return { type: "presence.snapshot", onlineUserIds };
  }

  if (payload.type === "presence.changed" && typeof payload.userId === "string" &&
      (payload.status === "online" || payload.status === "offline")) {
    return { type: "presence.changed", userId: payload.userId, status: payload.status };
  }

  if (payload.type === "message.created" && isObject(payload.message)) {
    const { conversationId, id, body, createdAt, senderId } = payload.message;
    if (typeof conversationId !== "string" || typeof id !== "string" ||
        typeof body !== "string" || typeof createdAt !== "string" || typeof senderId !== "string") return null;

    return {
      type: "message",
      conversationId,
      message: { id, text: body, time: createdAt, sent: senderId === currentUserId },
    };
  }

  if (payload.type === "conversation.read" && typeof payload.conversationId === "string" &&
      typeof payload.lastReadAt === "string") {
    return { type: "read", conversationId: payload.conversationId, lastReadAt: payload.lastReadAt };
  }

  return null;
}
