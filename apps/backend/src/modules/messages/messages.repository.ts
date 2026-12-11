import { Prisma } from "@prisma/client";
import { prisma } from "../../database/client.js";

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

export async function listConversations(userId: string, friendIds: string[]) {
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [
        { participantAId: userId, participantBId: { in: friendIds } },
        { participantBId: userId, participantAId: { in: friendIds } },
      ],
    },
    orderBy: { updatedAt: "desc" },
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

export async function listMessages(conversationId: string, userId: string) {
  return prisma.message.findMany({
    where: { conversationId, deletedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, senderId: true, body: true, createdAt: true },
  }).then((messages) => messages.map((message) => ({
    id: message.id,
    text: message.body,
    time: message.createdAt.toISOString(),
    sent: message.senderId === userId,
  })));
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
