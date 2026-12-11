import {
  MessageConversationNotFoundError,
  MessageParticipantNotFoundError,
  SelfConversationError,
} from "./messages.errors.js";
import {
  createMessage as createMessageRecord,
  createOrFindConversation,
  findActiveTalent,
  findConversationForParticipant,
  listConversations as listConversationRecords,
  listMessages as listMessageRecords,
  markConversationRead as markConversationReadRecord,
} from "./messages.repository.js";
import { publishNewMessage } from "./messages.websocket.js";

export async function startConversation(currentUserId: string, participantId: string) {
  const normalizedParticipantId = participantId.toLowerCase();
  if (currentUserId.toLowerCase() === normalizedParticipantId) {
    throw new SelfConversationError();
  }

  const participant = await findActiveTalent(normalizedParticipantId);
  if (!participant) throw new MessageParticipantNotFoundError();

  return createOrFindConversation(currentUserId.toLowerCase(), participant.id);
}

export function listConversations(userId: string) {
  return listConversationRecords(userId.toLowerCase());
}

export async function listMessages(conversationId: string, userId: string) {
  if (!await findConversationForParticipant(conversationId, userId.toLowerCase())) {
    throw new MessageConversationNotFoundError();
  }
  return listMessageRecords(conversationId, userId.toLowerCase());
}

export async function sendMessage(conversationId: string, userId: string, body: string) {
  const conversation = await findConversationForParticipant(conversationId, userId.toLowerCase());
  if (!conversation) throw new MessageConversationNotFoundError();

  const message = await createMessageRecord(conversation.id, userId.toLowerCase(), body);
  publishNewMessage(
    [conversation.participantAId, conversation.participantBId],
    {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
    },
  );
  return {
    id: message.id,
    text: message.body,
    time: message.createdAt.toISOString(),
    sent: true,
  };
}

export async function markConversationRead(conversationId: string, userId: string): Promise<void> {
  const result = await markConversationReadRecord(conversationId, userId.toLowerCase(), new Date());
  if (result.count !== 1) throw new MessageConversationNotFoundError();
}
