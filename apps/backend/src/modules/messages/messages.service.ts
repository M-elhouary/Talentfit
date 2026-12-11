import {
  MessageConversationNotFoundError,
  MessageFriendshipRequiredError,
  MessageParticipantNotFoundError,
  SelfConversationError,
} from "./messages.errors.js";
import {
  areAcceptedFriends,
  listFriends as listFriendRecords,
} from "../friends/friends.repository.js";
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
  const normalizedCurrentUserId = currentUserId.toLowerCase();
  const normalizedParticipantId = participantId.toLowerCase();
  if (normalizedCurrentUserId === normalizedParticipantId) {
    throw new SelfConversationError();
  }

  if (!await areAcceptedFriends(normalizedCurrentUserId, normalizedParticipantId)) {
    throw new MessageFriendshipRequiredError();
  }

  const participant = await findActiveTalent(normalizedParticipantId);
  if (!participant) throw new MessageParticipantNotFoundError();

  return createOrFindConversation(normalizedCurrentUserId, participant.id);
}

export async function listConversations(userId: string) {
  const normalizedUserId = userId.toLowerCase();
  const friends = await listFriendRecords(normalizedUserId);
  return listConversationRecords(normalizedUserId, friends.map((friend) => friend.userId));
}

async function findAccessibleConversation(conversationId: string, userId: string) {
  const currentUserId = userId.toLowerCase();
  const conversation = await findConversationForParticipant(conversationId, currentUserId);
  if (!conversation) throw new MessageConversationNotFoundError();

  const otherParticipantId = conversation.participantAId === currentUserId
    ? conversation.participantBId
    : conversation.participantAId;
  if (!await areAcceptedFriends(currentUserId, otherParticipantId)) {
    throw new MessageConversationNotFoundError();
  }

  return conversation;
}

export async function listMessages(conversationId: string, userId: string) {
  const currentUserId = userId.toLowerCase();
  await findAccessibleConversation(conversationId, currentUserId);
  return listMessageRecords(conversationId, currentUserId);
}

export async function sendMessage(conversationId: string, userId: string, body: string) {
  const currentUserId = userId.toLowerCase();
  const conversation = await findAccessibleConversation(conversationId, currentUserId);

  const message = await createMessageRecord(conversation.id, currentUserId, body);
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
  const currentUserId = userId.toLowerCase();
  await findAccessibleConversation(conversationId, currentUserId);
  const result = await markConversationReadRecord(conversationId, currentUserId, new Date());
  if (result.count !== 1) throw new MessageConversationNotFoundError();
}
