import { Prisma } from "@prisma/client";
import { prisma } from "../../database/client.js";
import type { MessagePagination } from "./messages.schemas.js";

const participantSelect = {
  id: true,
  role: true,
  studentProfile: { select: { firstName: true, lastName: true } },
} as const;

export async function findActiveTalent(userId: string) {
  return prisma.user.findFirst({
    where: { id: userId, role: "TALENT", isActive: true },
    select: { id: true },
  });
}

export async function createOrFindConversation(firstUserId: string, secondUserId: string) {
  const [participantAId, participantBId] = [firstUserId, secondUserId].sort();
  const where = { participantAId_participantBId: { participantAId, participantBId } };
  const include = {
    participantA: { select: participantSelect },
    participantB: { select: participantSelect },
    messages: {
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" as const },
      take: 1,
      select: { body: true, createdAt: true },
    },
  };

  try {
    return await prisma.conversation.upsert({
      where,
      create: {
        participantAId,
        participantBId,
        participants: {
          create: [{ userId: participantAId }, { userId: participantBId }],
        },
      },
      update: {},
      include,
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
      throw error;
    }

    const conversation = await prisma.conversation.findUnique({ where, include });
    if (!conversation) throw error;
    return conversation;
  }
}

export async function listConversations(
  userId: string,
  friendIds: string[],
  pagination: MessagePagination,
) {
  const where: Prisma.ConversationWhereInput = {
    AND: [
      {
        OR: [
          {
            participantAId: userId,
            participantBId: { in: friendIds },
            participantB: { is: { isActive: true } },
          },
          {
            participantBId: userId,
            participantAId: { in: friendIds },
            participantA: { is: { isActive: true } },
          },
        ],
      },
      ...(pagination.cursor ? [{
        OR: [
          { updatedAt: { lt: pagination.cursor.timestamp } },
          { updatedAt: pagination.cursor.timestamp, id: { lt: pagination.cursor.id } },
        ],
      }] : []),
    ],
  };
  const conversations = await prisma.conversation.findMany({
    where,
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: pagination.limit + 1,
    include: {
      participantA: { select: participantSelect },
      participantB: { select: participantSelect },
      participants: {
        where: { userId },
        select: { lastReadAt: true },
      },
      messages: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { body: true, createdAt: true },
      },
    },
  });

  return Promise.all(conversations.map(async (conversation) => {
    const lastReadAt = conversation.participants[0]?.lastReadAt;
    const unreadCount = await prisma.message.count({
      where: {
        conversationId: conversation.id,
        senderId: { not: userId },
        deletedAt: null,
        ...(lastReadAt ? { createdAt: { gt: lastReadAt } } : {}),
      },
    });
    const participant = conversation.participantAId === userId
      ? conversation.participantB
      : conversation.participantA;
    const lastMessage = conversation.messages[0];
    return {
      summary: {
        id: conversation.id,
        participant: {
          id: participant.id,
          name: [participant.studentProfile?.firstName, participant.studentProfile?.lastName]
            .filter(Boolean)
            .join(" ") || "Talent",
          role: "Talent",
        },
        preview: lastMessage?.body ?? "",
        time: lastMessage?.createdAt.toISOString() ?? conversation.updatedAt.toISOString(),
        unread: unreadCount > 0,
      },
      cursor: { id: conversation.id, timestamp: conversation.updatedAt },
    };
  }));
}

export async function findConversationForParticipant(conversationId: string, userId: string) {
  return prisma.conversation.findFirst({
    where: {
      id: conversationId,
      OR: [{ participantAId: userId }, { participantBId: userId }],
    },
    select: { id: true, participantAId: true, participantBId: true },
  });
}

export async function listMessages(conversationId: string, pagination: MessagePagination) {
  const where: Prisma.MessageWhereInput = {
    conversationId,
    deletedAt: null,
    ...(pagination.cursor ? {
      OR: [
        { createdAt: { lt: pagination.cursor.timestamp } },
        { createdAt: pagination.cursor.timestamp, id: { lt: pagination.cursor.id } },
      ],
    } : {}),
  };
  return prisma.message.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: pagination.limit + 1,
    select: { id: true, senderId: true, body: true, createdAt: true },
  });
}

export async function findParticipantLastReadAt(conversationId: string, userId: string) {
  return prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: { lastReadAt: true },
  });
}

export async function createMessage(conversationId: string, senderId: string, body: string) {
  return prisma.$transaction(async (transaction) => {
    const message = await transaction.message.create({
      data: { conversationId, senderId, body },
      select: {
        id: true,
        conversationId: true,
        senderId: true,
        body: true,
        createdAt: true,
        conversation: { select: { participantAId: true, participantBId: true } },
      },
    });
    await transaction.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: message.createdAt },
    });
    return message;
  });
}

export async function markConversationRead(conversationId: string, userId: string, readAt: Date) {
  return prisma.conversationParticipant.updateMany({
    where: { conversationId, userId },
    data: { lastReadAt: readAt },
  });
}
