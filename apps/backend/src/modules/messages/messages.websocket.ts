import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import {
  getActiveWebSocketSessionIds,
  getAuthenticatedSession,
} from "../auth/auth.service.js";
import { getSessionToken } from "../auth/session-cookie.js";
import {
  disconnectSessionConnections,
  getConnectedSessionIds,
  registerSessionConnection,
} from "../auth/session-connections.js";
import { listFriends } from "../friends/friends.repository.js";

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

type PresenceEvent = {
  userId: string;
  status: "online" | "offline";
  changedAt: string;
};

type AuthenticatedSession = NonNullable<Awaited<ReturnType<typeof getAuthenticatedSession>>>;

const webSocketServer = new WebSocketServer({ noServer: true });
const userSockets = new Map<string, Set<WebSocket>>();
const offlineTimers = new Map<string, NodeJS.Timeout>();
const aliveSockets = new WeakSet<WebSocket>();
const presenceGracePeriodMs = 1000;
const heartbeatIntervalMs = 30_000;
const invalidSessionCloseCode = 4001;
let heartbeatTimer: NodeJS.Timeout | undefined;
let isClosing = false;
let isCheckingConnections = false;

export function attachMessagesWebSocket(server: Server): void {
  isClosing = false;
  if (!heartbeatTimer) {
    heartbeatTimer = setInterval(() => {
      void checkWebSocketConnections();
    }, heartbeatIntervalMs);
    heartbeatTimer.unref();
  }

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
    const session = await getAuthenticatedSession(getSessionToken(request.headers.cookie));
    if (!session) {
      rejectUpgrade(socket, 401, "Unauthorized");
      return;
    }
    const friends = await listFriends(session.user.id);
    const friendIds = friends.map((friend) => friend.userId);

    webSocketServer.handleUpgrade(request, socket, head, (webSocket) => {
      aliveSockets.add(webSocket);
      webSocket.on("pong", () => aliveSockets.add(webSocket));
      webSocket.on("error", (error) => {
        console.error("Messaging WebSocket connection error.", error);
      });
      const unregisterSession = registerSessionConnection(session.sessionId, () => {
        if (webSocket.readyState === WebSocket.OPEN) {
          webSocket.close(invalidSessionCloseCode, "Session is no longer valid.");
        }
      });
      const expiryTimer = setTimeout(() => {
        disconnectSessionConnections([session.sessionId]);
      }, Math.max(0, session.expiresAt.getTime() - Date.now()));
      expiryTimer.unref();
      let sockets: Set<WebSocket> | undefined;
      webSocket.on("close", () => {
        clearTimeout(expiryTimer);
        unregisterSession();
        if (!sockets) return;
        sockets.delete(webSocket);
        if (sockets.size === 0 && !isClosing) {
          scheduleOfflinePresence(session.user.id, sockets);
        }
      });

      void activateAuthenticatedSocket(webSocket, session, friendIds, (activeSockets) => {
        sockets = activeSockets;
      }).catch((error: unknown) => {
        console.error("Failed to validate messaging WebSocket session.", error);
        webSocket.terminate();
      });
    });
  } catch (error) {
    console.error("Failed to authenticate messaging WebSocket connection.", error);
    rejectUpgrade(socket, 500, "Internal Server Error");
  }
}

async function activateAuthenticatedSocket(
  webSocket: WebSocket,
  session: AuthenticatedSession,
  friendIds: readonly string[],
  onActivated: (sockets: Set<WebSocket>) => void,
): Promise<void> {
  const activeSessionIds = await getActiveWebSocketSessionIds([session.sessionId]);
  if (!activeSessionIds.includes(session.sessionId)) {
    disconnectSessionConnections([session.sessionId]);
    return;
  }
  if (webSocket.readyState !== WebSocket.OPEN) return;

  const sockets = userSockets.get(session.user.id) ?? new Set<WebSocket>();
  const wasOnline = userSockets.has(session.user.id);
  const offlineTimer = offlineTimers.get(session.user.id);
  if (offlineTimer) {
    clearTimeout(offlineTimer);
    offlineTimers.delete(session.user.id);
  }
  sockets.add(webSocket);
  userSockets.set(session.user.id, sockets);
  sendToSocket(webSocket, {
    type: "presence.snapshot",
    onlineUserIds: friendIds.filter((friendId) => userSockets.has(friendId)),
  });
  if (!wasOnline) publishPresence(friendIds, session.user.id, "online");
  onActivated(sockets);
}

function rejectUpgrade(socket: Duplex, status: number, message: string): void {
  if (socket.destroyed) return;
  socket.end(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

function scheduleOfflinePresence(userId: string, sockets: Set<WebSocket>): void {
  const timer = setTimeout(() => {
    offlineTimers.delete(userId);
    void finishOfflinePresence(userId, sockets);
  }, presenceGracePeriodMs);
  timer.unref();
  offlineTimers.set(userId, timer);
}

async function finishOfflinePresence(userId: string, sockets: Set<WebSocket>): Promise<void> {
  if (isClosing || userSockets.get(userId) !== sockets || sockets.size > 0) return;

  try {
    const friends = await listFriends(userId);
    if (isClosing || userSockets.get(userId) !== sockets || sockets.size > 0) return;
    userSockets.delete(userId);
    publishPresence(friends.map((friend) => friend.userId), userId, "offline");
  } catch (error) {
    if (userSockets.get(userId) === sockets && sockets.size === 0) userSockets.delete(userId);
    console.error("Failed to notify friends about messaging presence.", error);
  }
}

function publishPresence(userIds: readonly string[], userId: string, status: PresenceEvent["status"]): void {
  publishToUsers(userIds, {
    type: "presence.changed",
    userId,
    status,
    changedAt: new Date().toISOString(),
  } satisfies PresenceEvent & { type: "presence.changed" });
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
      sendToSocket(socket, serializedEvent);
    }
  }
}

function sendToSocket(socket: WebSocket, event: object | string): void {
  if (socket.readyState !== WebSocket.OPEN) return;
  socket.send(typeof event === "string" ? event : JSON.stringify(event), (error) => {
    if (error) console.error("Failed to deliver messaging WebSocket event.", error);
  });
}

async function checkWebSocketConnections(): Promise<void> {
  if (isCheckingConnections) return;
  isCheckingConnections = true;

  try {
    const sessionIds = getConnectedSessionIds();
    const activeSessionIds = new Set(await getActiveWebSocketSessionIds(sessionIds));
    for (const sessionId of sessionIds) {
      if (!activeSessionIds.has(sessionId)) disconnectSessionConnections([sessionId]);
    }

    for (const socket of webSocketServer.clients) {
      if (socket.readyState !== WebSocket.OPEN) continue;
      if (!aliveSockets.has(socket)) {
        socket.terminate();
        continue;
      }

      aliveSockets.delete(socket);
      socket.ping((error: Error | undefined) => {
        if (error) {
          console.error("Failed to ping messaging WebSocket client.", error);
          socket.terminate();
        }
      });
    }
  } catch (error) {
    console.error("Failed to validate messaging WebSocket sessions.", error);
    for (const socket of webSocketServer.clients) socket.terminate();
  } finally {
    isCheckingConnections = false;
  }
}

export function closeMessagesWebSocket(): Promise<void> {
  isClosing = true;
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = undefined;
  }
  for (const timer of offlineTimers.values()) clearTimeout(timer);
  offlineTimers.clear();
  userSockets.clear();
  for (const socket of webSocketServer.clients) socket.terminate();
  return new Promise((resolve, reject) => {
    webSocketServer.close((error) => error ? reject(error) : resolve());
  });
}
