import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { getSessionUser } from "../auth/auth.service.js";
import { getSessionToken } from "../auth/session-cookie.js";

type NewMessageEvent = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
};

type ConversationReadEvent = {
  conversationId: string;
  readerId: string;
  lastReadAt: string;
};

const webSocketServer = new WebSocketServer({ noServer: true });
const userSockets = new Map<string, Set<WebSocket>>();

export function attachMessagesWebSocket(server: Server): void {
  server.on("upgrade", (request, socket, head) => {
    if (new URL(request.url ?? "/", "http://localhost").pathname !== "/api/chat/ws") {
      rejectUpgrade(socket, 404, "Not Found");
      return;
    }
    void authenticateUpgrade(request, socket, head);
  });
}

async function authenticateUpgrade(
  request: IncomingMessage,
  socket: Duplex,
  head: Buffer,
): Promise<void> {
  try {
    const user = await getSessionUser(getSessionToken(request.headers.cookie));
    if (!user) {
      rejectUpgrade(socket, 401, "Unauthorized");
      return;
    }
    if (user.role !== "TALENT") {
      rejectUpgrade(socket, 403, "Forbidden");
      return;
    }

    webSocketServer.handleUpgrade(request, socket, head, (webSocket) => {
      const sockets = userSockets.get(user.id) ?? new Set<WebSocket>();
      sockets.add(webSocket);
      userSockets.set(user.id, sockets);
      webSocket.on("error", (error) => {
        console.error("Messaging WebSocket connection error.", error);
      });
      webSocket.on("close", () => {
        sockets.delete(webSocket);
        if (sockets.size === 0) userSockets.delete(user.id);
      });
    });
  } catch (error) {
    console.error("Failed to authenticate messaging WebSocket connection.", error);
    rejectUpgrade(socket, 500, "Internal Server Error");
  }
}

function rejectUpgrade(socket: Duplex, status: number, message: string): void {
  if (socket.destroyed) return;
  socket.end(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

export function publishNewMessage(userIds: readonly string[], message: NewMessageEvent): void {
  publishToUsers(userIds, { type: "message.created", message });
}

export function publishConversationRead(
  userIds: readonly string[],
  event: ConversationReadEvent,
): void {
  publishToUsers(userIds, { type: "conversation.read", ...event });
}

function publishToUsers(userIds: readonly string[], event: object): void {
  const serializedEvent = JSON.stringify(event);
  for (const userId of userIds) {
    for (const socket of userSockets.get(userId) ?? []) {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(serializedEvent, (error) => {
          if (error) console.error("Failed to deliver messaging WebSocket event.", error);
        });
      }
    }
  }
}

export function closeMessagesWebSocket(): Promise<void> {
  for (const socket of webSocketServer.clients) socket.terminate();
  return new Promise((resolve, reject) => {
    webSocketServer.close((error) => error ? reject(error) : resolve());
  });
}
