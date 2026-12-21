import { apiRequest, jsonPost, readJson } from "./apiClient";

export type Conversation = {
  id: string;
  participant: { id: string; name: string; role: string; avatar?: string | null };
  preview: string;
  time: string;
  unread: boolean;
};

export type ChatMessage = { id: string; text: string; time: string; sent: boolean };

const conversationsPath = "/talent/conversations";

export const talentMessaging = {
  // Loads a page of conversations from the messaging API.
  async list(signal: AbortSignal, cursor?: string) {
    const query = cursor ? `?${new URLSearchParams({ cursor })}` : "";
    const response = await apiRequest(conversationsPath + query, { signal, cache: "no-store" });
    return readJson<{ conversations: Conversation[]; nextCursor: string | null }>(response);
  },
  // Loads a page of messages for a conversation.
  async history(id: string, signal: AbortSignal, cursor?: string) {
    const query = cursor ? `?${new URLSearchParams({ cursor })}` : "";
    const response = await apiRequest(`${conversationsPath}/${encodeURIComponent(id)}/messages${query}`, { signal, cache: "no-store" });
    return readJson<{ messages: ChatMessage[]; nextCursor: string | null; peerReadAt: string | null }>(response);
  },
  // Creates or opens a conversation with another user.
  async start(participantId: string) {
    return readJson<Conversation>(await apiRequest(conversationsPath, jsonPost({ participantId })));
  },
  // Sends a text message to a conversation.
  async send(id: string, text: string) {
    const response = await apiRequest(`${conversationsPath}/${encodeURIComponent(id)}/messages`, jsonPost({ body: text }));
    return readJson<ChatMessage>(response);
  },
  // Marks a conversation as read on the server.
  async markRead(id: string) {
    await apiRequest(`${conversationsPath}/${encodeURIComponent(id)}/read`, { method: "PATCH" });
  },
};
