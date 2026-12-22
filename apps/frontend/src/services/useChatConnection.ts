import { useCallback, useEffect, useRef, useState } from "react";
import { getTalentFriends } from "./friendsApi";
import { talentMessaging } from "./messagesApi";
import { parseSocketUpdate, type ChatEvent } from "./chatEvents";

// Manages the WebSocket connection, presence and unread conversations.
export function useChatConnection(userId: string | null, friendshipVersion: number, onSessionRevoked: () => void) {
  const [events] = useState(() => new EventTarget());
  const [connected, setConnected] = useState(false);
  const [connectionVersion, setConnectionVersion] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState<ReadonlySet<string> | null>(null);
  const [unreadConversations, setUnreadConversations] = useState<ReadonlySet<string>>(() => new Set());
  const pendingUnreadUpdates = useRef<Map<string, boolean> | null>(null);
  const [friendshipRevision, setFriendshipRevision] = useState(0);
  const previousFriends = useRef<{ userId: string; ids: string } | null>(null);

  // Adds or removes a conversation from the unread indicator list.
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

    // Loads unread conversation IDs from all available pages.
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
    const currentUserId = userId;
    let socket: WebSocket;
    let retry: number | undefined;
    let disposed = false;
    const url = new URL("/api/chat/ws", window.location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

    // Opens the chat WebSocket and handles events and reconnection.
    function connect() {
      socket = new WebSocket(url);
      socket.onopen = () => {
        if (disposed) return;
        setConnected(true);
        setConnectionVersion((version) => version + 1);
      };
      socket.onmessage = (event) => {
        if (disposed || typeof event.data !== "string") return;
        const update = parseSocketUpdate(event.data, currentUserId);
        if (!update) return;

        if (update.type === "presence.snapshot") {
          setOnlineUsers(new Set(update.onlineUserIds));
          return;
        }

        if (update.type === "presence.changed") {
          setOnlineUsers((current) => {
            if (!current) return current;
            const next = new Set(current);
            if (update.status === "online") next.add(update.userId);
            else next.delete(update.userId);
            return next;
          });
          return;
        }

        if (update.type === "message" && !update.message.sent) updateUnread(update.conversationId, true);
        events.dispatchEvent(new CustomEvent<ChatEvent>("chat", { detail: update }));
      };
      socket.onclose = (event) => {
        if (disposed) return;
        setConnected(false);
        setOnlineUsers(null);
        // The backend uses code 4001 when the session is no longer valid.
        if (event.code === 4001) {
          onSessionRevoked();
          return;
        }
        retry = window.setTimeout(connect, 3000);
      };
    }
    connect();
    return () => {
      disposed = true;
      window.clearTimeout(retry);
      socket.close();
    };
  }, [events, userId, friendshipRevision, updateUnread, onSessionRevoked]);

  return { events, connected, connectionVersion, onlineUsers, unreadCount: unreadConversations.size, updateUnread };
}

export type ChatConnection = ReturnType<typeof useChatConnection>;
export type { ChatEvent };
