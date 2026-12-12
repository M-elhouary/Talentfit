import { useCallback, useEffect, useRef, useState } from "react";
import { getTalentFriends, talentMessaging, type ChatMessage } from "./api";

type ChatEvent =
  | { type: "message"; conversationId: string; message: ChatMessage }
  | { type: "read"; conversationId: string; lastReadAt: string };

export function useChatConnection(userId: string | null, friendshipVersion: number) {
  const [events] = useState(() => new EventTarget());
  const [connected, setConnected] = useState(false);
  const [connectionVersion, setConnectionVersion] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState<ReadonlySet<string> | null>(null);
  const [unreadConversations, setUnreadConversations] = useState<ReadonlySet<string>>(() => new Set());
  const pendingUnreadUpdates = useRef<Map<string, boolean> | null>(null);
  const [friendshipRevision, setFriendshipRevision] = useState(0);
  const previousFriends = useRef<{ userId: string; ids: string } | null>(null);

  const updateUnread = useCallback((id: string, unread: boolean) => {
    pendingUnreadUpdates.current?.set(id, unread);
    setUnreadConversations((current) => {
      if (current.has(id) === unread) return current;
      const next = new Set(current);
      if (unread) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  useEffect(() => {
    setUnreadConversations(new Set());
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const updates = new Map<string, boolean>();
    pendingUnreadUpdates.current = updates;

    async function loadUnreadConversations() {
      const unread = new Set<string>();
      let cursor: string | undefined;
      do {
        const page = await talentMessaging.list(controller.signal, cursor);
        for (const conversation of page.conversations) {
          if (conversation.unread) unread.add(conversation.id);
        }
        cursor = page.nextCursor ?? undefined;
      } while (cursor && !controller.signal.aborted);
      if (controller.signal.aborted) return;
      for (const [id, isUnread] of updates) {
        if (isUnread) unread.add(id);
        else unread.delete(id);
      }
      setUnreadConversations(unread);
    }
    void loadUnreadConversations().catch(() => {
      // Keep the last known unread state if the list is temporarily unavailable.
    }).finally(() => {
      if (pendingUnreadUpdates.current === updates) pendingUnreadUpdates.current = null;
    });
    return () => {
      controller.abort();
      if (pendingUnreadUpdates.current === updates) pendingUnreadUpdates.current = null;
    };
  }, [userId, connectionVersion, friendshipVersion]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    getTalentFriends(controller.signal).then((friends) => {
      if (controller.signal.aborted) return;
      const ids = JSON.stringify(friends.map((friend) => friend.userId).sort());
      const previous = previousFriends.current;
      previousFriends.current = { userId, ids };
      // The server sends a new presence snapshot on connection.
      if (previous?.userId === userId && previous.ids !== ids) setFriendshipRevision((version) => version + 1);
    }).catch(() => {
      // Keep presence updates flowing if the friends list is temporarily unavailable.
    });
    return () => controller.abort();
  }, [userId, friendshipVersion]);

  useEffect(() => {
    setConnected(false);
    setOnlineUsers(null);
    if (!userId) return;
    let socket: WebSocket;
    let retry: number | undefined;
    let disposed = false;
    const url = new URL("/api/chat/ws", window.location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

    function connect() {
      socket = new WebSocket(url);
      socket.onopen = () => {
        if (disposed) return;
        setConnected(true);
        setConnectionVersion((version) => version + 1);
      };
      socket.onmessage = (event) => {
        if (disposed || typeof event.data !== "string") return;
        try {
          const payload = JSON.parse(event.data);
          if (payload?.type === "presence.snapshot" && Array.isArray(payload.onlineUserIds)) {
            setOnlineUsers(new Set(payload.onlineUserIds.filter((id: unknown): id is string => typeof id === "string")));
          } else if (payload?.type === "presence.changed" && typeof payload.userId === "string" &&
            (payload.status === "online" || payload.status === "offline")) {
            const { userId, status } = payload;
            setOnlineUsers((current) => {
              if (!current) return current;
              const next = new Set(current);
              if (status === "online") next.add(userId);
              else next.delete(userId);
              return next;
            });
          } else if (payload?.type === "message.created") {
            const message = payload.message;
            if (typeof message?.conversationId !== "string" || typeof message.id !== "string" ||
              typeof message.body !== "string" || typeof message.createdAt !== "string" || typeof message.senderId !== "string") return;
            const sent = message.senderId === userId;
            if (!sent) updateUnread(message.conversationId, true);
            events.dispatchEvent(new CustomEvent<ChatEvent>("chat", {
              detail: {
                type: "message",
                conversationId: message.conversationId,
                message: { id: message.id, text: message.body, time: message.createdAt, sent },
              },
            }));
          } else if (payload?.type === "conversation.read" && typeof payload.conversationId === "string" && typeof payload.lastReadAt === "string") {
            events.dispatchEvent(new CustomEvent<ChatEvent>("chat", {
              detail: { type: "read", conversationId: payload.conversationId, lastReadAt: payload.lastReadAt },
            }));
          }
        } catch {
          // Ignore malformed events and keep the connection open.
        }
      };
      socket.onclose = () => {
        if (disposed) return;
        setConnected(false);
        setOnlineUsers(null);
        retry = window.setTimeout(connect, 3000);
      };
    }
    connect();
    return () => {
      disposed = true;
      window.clearTimeout(retry);
      socket.close();
    };
  }, [events, userId, friendshipRevision, updateUnread]);

  return { events, connected, connectionVersion, onlineUsers, unreadCount: unreadConversations.size, updateUnread };
}

export type ChatConnection = ReturnType<typeof useChatConnection>;
export type { ChatEvent };
