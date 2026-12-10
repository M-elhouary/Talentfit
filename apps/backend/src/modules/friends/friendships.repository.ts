import { prisma } from "../../database/client.js";

export async function createFriendRequest(requesterId: string, recipientId: string) {
  return prisma.friendRequest.create({
    data: {
      requesterId,
      recipientId,
    },
    select: {
      id: true,
      requesterId: true,
      recipientId: true,
      createdAt: true,
    },
  });
}

export async function listIncomingFriendRequests(userId: string) {
  return prisma.friendRequest.findMany({
    where: { recipientId: userId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: { id: true, requesterId: true, recipientId: true, createdAt: true },
  });
}

export async function listOutgoingFriendRequests(userId: string) {
  return prisma.friendRequest.findMany({
    where: { requesterId: userId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: { id: true, requesterId: true, recipientId: true, createdAt: true },
  });
}

export async function listFriendships(userId: string) {
  const friendships = await prisma.friendRequest.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: userId }, { recipientId: userId }],
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      requesterId: true,
      recipientId: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return friendships.map(({ requesterId, recipientId, ...friendship }) => ({
    ...friendship,
    userId: requesterId === userId ? recipientId : requesterId,
  }));
}

export async function findFriendRequestById(requestId: string) {
  return prisma.friendRequest.findUnique({
    where: { id: requestId },
    select: { id: true, requesterId: true, recipientId: true, status: true },
  });
}

export async function acceptFriendRequest(requestId: string, recipientId: string, updatedAt: Date) {
  return prisma.friendRequest.updateMany({
    where: { id: requestId, recipientId, status: "PENDING" },
    data: { status: "ACCEPTED", updatedAt },
  });
}

export async function removeFriendship(userId: string, friendUserId: string) {
  return prisma.friendRequest.deleteMany({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: userId, recipientId: friendUserId },
        { requesterId: friendUserId, recipientId: userId },
      ],
    },
  });
}
