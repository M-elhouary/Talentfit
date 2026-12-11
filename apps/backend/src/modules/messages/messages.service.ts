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
  encodeMessagePageCursor,
  type MessagePagination,
} from "./messages.schemas.js";
import {
  createMessage as createMessageRecord,
  createOrFindConversation,
  findActiveTalent,
  findConversationForParticipant,
  findParticipantLastReadAt,
  listConversations as listConversationRecords,
  listMessages as listMessageRecords,
  markConversationRead as markConversationReadRecord,
} from "./messages.repository.js";
import { publishConversationRead, publishNewMessage } from "./messages.websocket.js";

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

export async function listConversations(userId: string, pagination: MessagePagination) {
  const normalizedUserId = userId.toLowerCase();
  const friends = await listFriendRecords(normalizedUserId);
  const records = await listConversationRecords(
    normalizedUserId,
    friends.map((friend) => friend.userId),
    pagination,
  );
  const hasMore = records.length > pagination.limit;
  const page = records.slice(0, pagination.limit);
  const lastRecord = page.at(-1);
  return {
    conversations: page.map(({ summary }) => summary),
    nextCursor: hasMore && lastRecord ? encodeMessagePageCursor(lastRecord.cursor) : null,
  };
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

export async function listMessages(
  conversationId: string,
  userId: string,
  pagination: MessagePagination,
) {
  const currentUserId = userId.toLowerCase();
  const conversation = await findAccessibleConversation(conversationId, currentUserId);
  const otherParticipantId = conversation.participantAId === currentUserId
    ? conversation.participantBId
    : conversation.participantAId;
  const [records, peerParticipant] = await Promise.all([
    listMessageRecords(conversationId, pagination),
    findParticipantLastReadAt(conversationId, otherParticipantId),
  ]);
  const hasMore = records.length > pagination.limit;
  const page = records.slice(0, pagination.limit).reverse();
  const oldestMessage = page[0];
  return {
    peerReadAt: peerParticipant?.lastReadAt?.toISOString() ?? null,
    messages: page.map((message) => ({
      id: message.id,
      text: message.body,
      time: message.createdAt.toISOString(),
      sent: message.senderId === currentUserId,
    })),
    nextCursor: hasMore && oldestMessage
      ? encodeMessagePageCursor({ id: oldestMessage.id, timestamp: oldestMessage.createdAt })
      : null,
  };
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
  const conversation = await findAccessibleConversation(conversationId, currentUserId);
  const lastReadAt = new Date();
  const result = await markConversationReadRecord(conversationId, currentUserId, lastReadAt);
  if (result.count !== 1) throw new MessageConversationNotFoundError();

  const otherParticipantId = conversation.participantAId === currentUserId
    ? conversation.participantBId
    : conversation.participantAId;
  publishConversationRead([otherParticipantId], {
    conversationId: conversation.id,
    readerId: currentUserId,
    lastReadAt: lastReadAt.toISOString(),
  });
}
